#include "sim_pipeline.hpp"

#include <algorithm>
#include <array>
#include <cstring>

SimPipeline::~SimPipeline() {
    destroy();
}

VkPipeline SimPipeline::create_compute_pipeline(const std::string& spv_rel_path, VkPipelineLayout layout) {
    VkShaderModule mod = ctx_->load_shader_module(spv_rel_path);

    VkPipelineShaderStageCreateInfo stage{};
    stage.sType = VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO;
    stage.stage = VK_SHADER_STAGE_COMPUTE_BIT;
    stage.module = mod;
    stage.pName = "main";

    VkComputePipelineCreateInfo ci{};
    ci.sType = VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO;
    ci.stage = stage;
    ci.layout = layout;

    VkPipeline pipe = VK_NULL_HANDLE;
    vk_check(vkCreateComputePipelines(ctx_->device(), VK_NULL_HANDLE, 1, &ci, nullptr, &pipe),
             ("vkCreateComputePipelines(" + spv_rel_path + ")").c_str());

    vkDestroyShaderModule(ctx_->device(), mod, nullptr);
    return pipe;
}

void SimPipeline::init(const VkContext& ctx, uint32_t num_particles) {
    ctx_ = &ctx;
    num_particles_ = num_particles;
    sim_set_idx_ = 0;

    // v3: FP32 pos_aux (16B/p), FP16 vel_aux (8B/p = 64 MB!), FP16 grid (8B/cell), FP32 pressure
    const VkDeviceSize pos_bytes      = static_cast<VkDeviceSize>(num_particles_) * 16;
    const VkDeviceSize vel_bytes      = static_cast<VkDeviceSize>(num_particles_) * 8;
    const VkDeviceSize g_i32x4_bytes  = static_cast<VkDeviceSize>(sim_abi::GRID_CELLS) * 16;
    const VkDeviceSize g_f16x4_bytes  = static_cast<VkDeviceSize>(sim_abi::GRID_CELLS) * 8;
    const VkDeviceSize g_f32_bytes    = static_cast<VkDeviceSize>(sim_abi::GRID_CELLS) * 4;
    const VkDeviceSize g_f16x2_bytes  = static_cast<VkDeviceSize>(sim_abi::GRID_CELLS) * 4;
    const VkDeviceSize mg_f32_bytes   = static_cast<VkDeviceSize>(sim_abi::MG_COARSE_CELLS) * 4;
    const VkDeviceSize mg_f16x2_bytes = static_cast<VkDeviceSize>(sim_abi::MG_COARSE_CELLS) * 4;

    const VkBufferUsageFlags ssbo_usage = VK_BUFFER_USAGE_STORAGE_BUFFER_BIT;
    const VkMemoryPropertyFlags dev_mem = VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT;
    const VkMemoryPropertyFlags host_mem = VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT | VK_MEMORY_PROPERTY_HOST_COHERENT_BIT;

    for (uint32_t i = 0; i < 2; ++i) {
        sim_ubo_[i] = ctx_->create_buffer(sizeof(sim_abi::SimUBO), VK_BUFFER_USAGE_UNIFORM_BUFFER_BIT, host_mem, true);
        stats_readback_[i] = ctx_->create_buffer(sizeof(sim_abi::SimStats), VK_BUFFER_USAGE_TRANSFER_DST_BIT, host_mem, true);
    }
    pos_aux_          = ctx_->create_buffer(pos_bytes, ssbo_usage, dev_mem);
    vel_aux_          = ctx_->create_buffer(vel_bytes, ssbo_usage, dev_mem);
    p2g_accum_        = ctx_->create_buffer(g_i32x4_bytes, ssbo_usage | VK_BUFFER_USAGE_TRANSFER_DST_BIT, dev_mem);
    grid_fluid_vel_   = ctx_->create_buffer(g_f16x4_bytes, ssbo_usage, dev_mem);
    grid_air_a_       = ctx_->create_buffer(g_f16x4_bytes, ssbo_usage, dev_mem);
    grid_air_b_       = ctx_->create_buffer(g_f16x4_bytes, ssbo_usage, dev_mem);
    grid_mac_old_     = ctx_->create_buffer(g_f16x4_bytes, ssbo_usage, dev_mem);
    grid_mac_new_     = ctx_->create_buffer(g_f16x4_bytes, ssbo_usage, dev_mem);
    grid_pressure_    = ctx_->create_buffer(g_f32_bytes, ssbo_usage, dev_mem);
    grid_pressure_rhs_= ctx_->create_buffer(g_f16x2_bytes, ssbo_usage, dev_mem);
    stats_buf_        = ctx_->create_buffer(sizeof(sim_abi::SimStats),
                                            ssbo_usage | VK_BUFFER_USAGE_TRANSFER_SRC_BIT, dev_mem);
    mg_p_coarse_      = ctx_->create_buffer(mg_f32_bytes, ssbo_usage, dev_mem);
    mg_rhs_coarse_    = ctx_->create_buffer(mg_f16x2_bytes, ssbo_usage, dev_mem);

    // Descriptor Set 0 layout: b0 = SimUBO, b1..b13 = SSBOs
    std::array<VkDescriptorSetLayoutBinding, 14> bindings{};
    for (uint32_t i = 0; i < 14; ++i) {
        bindings[i].binding = i;
        bindings[i].descriptorType = (i == 0) ? VK_DESCRIPTOR_TYPE_UNIFORM_BUFFER
                                              : VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
        bindings[i].descriptorCount = 1;
        bindings[i].stageFlags = VK_SHADER_STAGE_COMPUTE_BIT | VK_SHADER_STAGE_VERTEX_BIT | VK_SHADER_STAGE_FRAGMENT_BIT;
    }

    VkDescriptorSetLayoutCreateInfo dsl_ci{};
    dsl_ci.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO;
    dsl_ci.bindingCount = static_cast<uint32_t>(bindings.size());
    dsl_ci.pBindings = bindings.data();
    vk_check(vkCreateDescriptorSetLayout(ctx_->device(), &dsl_ci, nullptr, &set_layout_),
             "vkCreateDescriptorSetLayout(sim)");

    VkPushConstantRange pcr{};
    pcr.stageFlags = VK_SHADER_STAGE_COMPUTE_BIT;
    pcr.offset = 0;
    pcr.size = sizeof(sim_abi::SimPushConstants);

    VkPipelineLayoutCreateInfo pl_ci{};
    pl_ci.sType = VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO;
    pl_ci.setLayoutCount = 1;
    pl_ci.pSetLayouts = &set_layout_;
    pl_ci.pushConstantRangeCount = 1;
    pl_ci.pPushConstantRanges = &pcr;
    vk_check(vkCreatePipelineLayout(ctx_->device(), &pl_ci, nullptr, &pipeline_layout_),
             "vkCreatePipelineLayout(sim)");

    std::array<VkDescriptorPoolSize, 2> pool_sizes{{
        {VK_DESCRIPTOR_TYPE_UNIFORM_BUFFER, 2},
        {VK_DESCRIPTOR_TYPE_STORAGE_BUFFER, 26},
    }};
    VkDescriptorPoolCreateInfo dp_ci{};
    dp_ci.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO;
    dp_ci.maxSets = 2;
    dp_ci.poolSizeCount = static_cast<uint32_t>(pool_sizes.size());
    dp_ci.pPoolSizes = pool_sizes.data();
    vk_check(vkCreateDescriptorPool(ctx_->device(), &dp_ci, nullptr, &desc_pool_),
             "vkCreateDescriptorPool(sim)");

    VkDescriptorSetLayout layouts[2] = {set_layout_, set_layout_};
    VkDescriptorSetAllocateInfo ds_ai{};
    ds_ai.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO;
    ds_ai.descriptorPool = desc_pool_;
    ds_ai.descriptorSetCount = 2;
    ds_ai.pSetLayouts = layouts;
    vk_check(vkAllocateDescriptorSets(ctx_->device(), &ds_ai, desc_sets_),
             "vkAllocateDescriptorSets(sim)");

    auto write_set = [&](VkDescriptorSet ds, const VkBufferResource& ubo_buf,
                         const VkBufferResource& air_prev, const VkBufferResource& air_curr) {
        const VkBufferResource* bufs[14] = {
            &ubo_buf, &pos_aux_, &vel_aux_, &p2g_accum_,
            &grid_fluid_vel_, &air_prev, &air_curr, &grid_mac_old_,
            &grid_mac_new_, &grid_pressure_, &grid_pressure_rhs_, &stats_buf_,
            &mg_p_coarse_, &mg_rhs_coarse_
        };
        std::array<VkDescriptorBufferInfo, 14> infos{};
        std::array<VkWriteDescriptorSet, 14> writes{};
        for (uint32_t i = 0; i < 14; ++i) {
            infos[i].buffer = bufs[i]->buffer;
            infos[i].offset = 0;
            infos[i].range = bufs[i]->size;

            writes[i].sType = VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET;
            writes[i].dstSet = ds;
            writes[i].dstBinding = i;
            writes[i].descriptorCount = 1;
            writes[i].descriptorType = (i == 0) ? VK_DESCRIPTOR_TYPE_UNIFORM_BUFFER
                                                : VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
            writes[i].pBufferInfo = &infos[i];
        }
        vkUpdateDescriptorSets(ctx_->device(), static_cast<uint32_t>(writes.size()), writes.data(), 0, nullptr);
    };

    write_set(desc_sets_[0], sim_ubo_[0], grid_air_a_, grid_air_b_);
    write_set(desc_sets_[1], sim_ubo_[1], grid_air_b_, grid_air_a_);

    pipe_init_particles_     = create_compute_pipeline("sim/init_particles.comp.spv",      pipeline_layout_);
    pipe_init_grid_          = create_compute_pipeline("sim/init_grid.comp.spv",           pipeline_layout_);
    pipe_p2g_                = create_compute_pipeline("sim/p2g.comp.spv",                 pipeline_layout_);
    pipe_grid_normalize_air_ = create_compute_pipeline("sim/grid_normalize_air.comp.spv",  pipeline_layout_);
    pipe_pressure_divergence_= create_compute_pipeline("sim/pressure_divergence.comp.spv", pipeline_layout_);
    pipe_mg_smooth_          = create_compute_pipeline("sim/mg_smooth.comp.spv",           pipeline_layout_);
    pipe_mg_restrict_        = create_compute_pipeline("sim/mg_restrict.comp.spv",         pipeline_layout_);
    pipe_mg_prolong_         = create_compute_pipeline("sim/mg_prolong.comp.spv",          pipeline_layout_);
    pipe_grid_project_couple_= create_compute_pipeline("sim/grid_project_couple.comp.spv", pipeline_layout_);
    pipe_stats_reduce_       = create_compute_pipeline("sim/stats_reduce.comp.spv",        pipeline_layout_);
}

void SimPipeline::init_g2p_pipeline(VkDescriptorSetLayout dsl_raster) {
    VkDescriptorSetLayout sets[2] = {set_layout_, dsl_raster};
    VkPushConstantRange pcr{VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(sim_abi::SimPushConstants)};
    VkPipelineLayoutCreateInfo pl_ci{};
    pl_ci.sType = VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO;
    pl_ci.setLayoutCount = 2;
    pl_ci.pSetLayouts = sets;
    pl_ci.pushConstantRangeCount = 1;
    pl_ci.pPushConstantRanges = &pcr;
    vk_check(vkCreatePipelineLayout(ctx_->device(), &pl_ci, nullptr, &g2p_pipeline_layout_),
             "vkCreatePipelineLayout(g2p_fused)");

    pipe_g2p_advect_ = create_compute_pipeline("sim/g2p_advect.comp.spv", g2p_pipeline_layout_);
}

void SimPipeline::destroy() {
    if (!ctx_ || ctx_->device() == VK_NULL_HANDLE) return;
    VkDevice dev = ctx_->device();
    vkDeviceWaitIdle(dev);

    auto destroy_pipe = [&](VkPipeline& p) {
        if (p != VK_NULL_HANDLE) {
            vkDestroyPipeline(dev, p, nullptr);
            p = VK_NULL_HANDLE;
        }
    };
    destroy_pipe(pipe_init_particles_);
    destroy_pipe(pipe_init_grid_);
    destroy_pipe(pipe_p2g_);
    destroy_pipe(pipe_grid_normalize_air_);
    destroy_pipe(pipe_pressure_divergence_);
    destroy_pipe(pipe_mg_smooth_);
    destroy_pipe(pipe_mg_restrict_);
    destroy_pipe(pipe_mg_prolong_);
    destroy_pipe(pipe_grid_project_couple_);
    destroy_pipe(pipe_g2p_advect_);
    destroy_pipe(pipe_stats_reduce_);

    if (desc_pool_ != VK_NULL_HANDLE) {
        vkDestroyDescriptorPool(dev, desc_pool_, nullptr);
        desc_pool_ = VK_NULL_HANDLE;
    }
    if (g2p_pipeline_layout_ != VK_NULL_HANDLE) {
        vkDestroyPipelineLayout(dev, g2p_pipeline_layout_, nullptr);
        g2p_pipeline_layout_ = VK_NULL_HANDLE;
    }
    if (pipeline_layout_ != VK_NULL_HANDLE) {
        vkDestroyPipelineLayout(dev, pipeline_layout_, nullptr);
        pipeline_layout_ = VK_NULL_HANDLE;
    }
    if (set_layout_ != VK_NULL_HANDLE) {
        vkDestroyDescriptorSetLayout(dev, set_layout_, nullptr);
        set_layout_ = VK_NULL_HANDLE;
    }

    ctx_->destroy_buffer(mg_rhs_coarse_);
    ctx_->destroy_buffer(mg_p_coarse_);
    for (uint32_t i = 0; i < 2; ++i) {
        ctx_->destroy_buffer(stats_readback_[i]);
        ctx_->destroy_buffer(sim_ubo_[i]);
    }
    ctx_->destroy_buffer(stats_buf_);
    ctx_->destroy_buffer(grid_pressure_rhs_);
    ctx_->destroy_buffer(grid_pressure_);
    ctx_->destroy_buffer(grid_mac_new_);
    ctx_->destroy_buffer(grid_mac_old_);
    ctx_->destroy_buffer(grid_air_b_);
    ctx_->destroy_buffer(grid_air_a_);
    ctx_->destroy_buffer(grid_fluid_vel_);
    ctx_->destroy_buffer(p2g_accum_);
    ctx_->destroy_buffer(vel_aux_);
    ctx_->destroy_buffer(pos_aux_);
    ctx_ = nullptr;
}

void SimPipeline::reset(const sim_abi::SimUBO& initial_ubo) {
    sim_set_idx_ = 0;
    sim_abi::SimUBO ubo = initial_ubo;
    ubo.flags = sim_abi::SIM_FLAG_STATS;
    std::memcpy(sim_ubo_[0].mapped, &ubo, sizeof(sim_abi::SimUBO));

    const uint32_t gx = sim_abi::GRID_X / sim_abi::WG_GRID_X;
    const uint32_t gy = sim_abi::GRID_Y / sim_abi::WG_GRID_Y;
    const uint32_t gz = sim_abi::GRID_Z / sim_abi::WG_GRID_Z;
    const uint32_t px = (num_particles_ + sim_abi::WG_PARTICLE_X - 1) / sim_abi::WG_PARTICLE_X;
    const uint32_t cx = (sim_abi::GRID_CELLS + sim_abi::WG_PARTICLE_X - 1) / sim_abi::WG_PARTICLE_X;

    VkCommandBuffer cmd = ctx_->begin_single_time_cmd();
    vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipeline_layout_,
                            0, 1, &desc_sets_[0], 0, nullptr);

    // Pure GPU init of 3D grid (also clears p2g_accum + stats) + all N particles
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_init_grid_);
    vkCmdDispatch(cmd, gx, gy, gz);

    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_init_particles_);
    vkCmdDispatch(cmd, px, 1, 1);

    ctx_->compute_barrier(cmd);

    // Populate initial GPU stats (both pass 0 particles & pass 1 grid)
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_stats_reduce_);
    sim_abi::SimPushConstants pc{0, 0, 0.0f, 0.0f};
    vkCmdPushConstants(cmd, pipeline_layout_, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(pc), &pc);
    vkCmdDispatch(cmd, px, 1, 1);
    ctx_->compute_barrier(cmd);

    pc.pass_param = 1;
    vkCmdPushConstants(cmd, pipeline_layout_, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(pc), &pc);
    vkCmdDispatch(cmd, cx, 1, 1);

    VkBufferMemoryBarrier bmb{};
    bmb.sType = VK_STRUCTURE_TYPE_BUFFER_MEMORY_BARRIER;
    bmb.srcAccessMask = VK_ACCESS_SHADER_WRITE_BIT;
    bmb.dstAccessMask = VK_ACCESS_TRANSFER_READ_BIT;
    bmb.srcQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    bmb.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    bmb.buffer = stats_buf_.buffer;
    bmb.size = sizeof(sim_abi::SimStats);
    vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT,
                         0, 0, nullptr, 1, &bmb, 0, nullptr);

    VkBufferCopy region{0, 0, sizeof(sim_abi::SimStats)};
    vkCmdCopyBuffer(cmd, stats_buf_.buffer, stats_readback_[0].buffer, 1, &region);
    vkCmdCopyBuffer(cmd, stats_buf_.buffer, stats_readback_[1].buffer, 1, &region);

    ctx_->end_single_time_cmd(cmd);
}

void SimPipeline::record_step(VkCommandBuffer cmd,
                              uint32_t frame_slot,
                              const sim_abi::SimUBO& ubo,
                              uint32_t mg_cycles,
                              float sor_omega,
                              bool run_stats,
                              VkDescriptorSet ds_raster,
                              bool fused_raster,
                              bool flip_z_order) {
    sim_abi::SimUBO step_ubo = ubo;
    step_ubo.flags = (run_stats ? sim_abi::SIM_FLAG_STATS : 0u) |
                     (fused_raster ? sim_abi::SIM_FLAG_FUSED_RASTER : 0u) |
                     (flip_z_order ? sim_abi::SIM_FLAG_FLIP_Z_ORDER : 0u);
    std::memcpy(sim_ubo_[sim_set_idx_].mapped, &step_ubo, sizeof(sim_abi::SimUBO));

    const uint32_t gx = sim_abi::GRID_X / sim_abi::WG_GRID_X;
    const uint32_t gy = sim_abi::GRID_Y / sim_abi::WG_GRID_Y;
    const uint32_t gz = sim_abi::GRID_Z / sim_abi::WG_GRID_Z;
    const uint32_t px = (num_particles_ + sim_abi::WG_PARTICLE_X - 1) / sim_abi::WG_PARTICLE_X;
    const uint32_t cx = (sim_abi::GRID_CELLS + sim_abi::WG_PARTICLE_X - 1) / sim_abi::WG_PARTICLE_X;

    vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipeline_layout_,
                            0, 1, &desc_sets_[sim_set_idx_], 0, nullptr);

    // TS_SIM_START written by caller right before raster buffer fills; mark clear end here
    ctx_->write_timestamp(cmd, frame_slot, TS_GRID_CLEAR_END);

    // 1. P2G scatter (8,000,000 particles -> 3D grid)
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_p2g_);
    vkCmdDispatch(cmd, px, 1, 1);
    ctx_->compute_barrier(cmd);
    ctx_->write_timestamp(cmd, frame_slot, TS_P2G_END);

    // 2. Normalize fluid velocity + clear p2g_accum in-place + advect air + reset stats
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_grid_normalize_air_);
    vkCmdDispatch(cmd, gx, gy, gz);
    ctx_->compute_barrier(cmd);
    ctx_->write_timestamp(cmd, frame_slot, TS_GRID_NORM_AIR_END);

    // 3. Coupled fluid+air divergence & compressibility RHS
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_pressure_divergence_);
    vkCmdDispatch(cmd, gx, gy, gz);
    ctx_->compute_barrier(cmd);
    ctx_->write_timestamp(cmd, frame_slot, TS_PRESSURE_DIV_END);

    // 4. 4-Level Geometric Multigrid V-Cycle Pressure Solver (LDS halo-tiled RB-SOR)
    auto dispatch_mg_level = [&](int level) {
        const uint32_t d = 1u << static_cast<uint32_t>(level);
        vkCmdDispatch(cmd, gx / d, gy / d, gz / d);
    };

    auto smooth_lvl = [&](int level, int sweeps) {
        vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_mg_smooth_);
        sim_abi::SimPushConstants pc{level, sweeps, sor_omega, 0.0f};
        vkCmdPushConstants(cmd, pipeline_layout_, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(pc), &pc);
        dispatch_mg_level(level);
        ctx_->compute_barrier(cmd);
    };

    auto restrict_to = [&](int coarse_level) {
        vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_mg_restrict_);
        sim_abi::SimPushConstants pc{coarse_level, 0, 0.0f, 0.0f};
        vkCmdPushConstants(cmd, pipeline_layout_, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(pc), &pc);
        dispatch_mg_level(coarse_level);
        ctx_->compute_barrier(cmd);
    };

    auto prolong_to = [&](int fine_level) {
        vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_mg_prolong_);
        sim_abi::SimPushConstants pc{fine_level, 0, 0.0f, 0.0f};
        vkCmdPushConstants(cmd, pipeline_layout_, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(pc), &pc);
        dispatch_mg_level(fine_level);
        ctx_->compute_barrier(cmd);
    };

    const uint32_t cycles = std::max(1u, mg_cycles);
    const int l0_sweeps = (cycles == 1u) ? 3 : 2;
    for (uint32_t c = 0; c < cycles; ++c) {
        smooth_lvl(0, l0_sweeps);
        restrict_to(1);
        smooth_lvl(1, 3);
        restrict_to(2);
        smooth_lvl(2, 4);
        restrict_to(3);
        smooth_lvl(3, 4);
        smooth_lvl(3, 4);
        prolong_to(2);
        smooth_lvl(2, 4);
        prolong_to(1);
        smooth_lvl(1, 3);
        prolong_to(0);
        smooth_lvl(0, l0_sweeps);
    }
    ctx_->write_timestamp(cmd, frame_slot, TS_PRESSURE_SOLVE_END);

    // 5. Pressure projection + two-way fluid-air drag/compression coupling
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_grid_project_couple_);
    vkCmdDispatch(cmd, gx, gy, gz);

    // Combined compute + transfer barrier (ensures both grid_project_couple AND pre-step raster buffer fills completed)
    {
        VkMemoryBarrier mb{};
        mb.sType = VK_STRUCTURE_TYPE_MEMORY_BARRIER;
        mb.srcAccessMask = VK_ACCESS_SHADER_WRITE_BIT | VK_ACCESS_TRANSFER_WRITE_BIT;
        mb.dstAccessMask = VK_ACCESS_SHADER_READ_BIT | VK_ACCESS_SHADER_WRITE_BIT;
        vkCmdPipelineBarrier(cmd,
                             VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT | VK_PIPELINE_STAGE_TRANSFER_BIT,
                             VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,
                             0, 1, &mb, 0, nullptr, 0, nullptr);
    }
    ctx_->write_timestamp(cmd, frame_slot, TS_GRID_PROJECT_END);

    // 6. Fused G2P FLIP/PIC + RK2 Advection + 8M Compute Raster + Subgroup Pass-0 Stats!
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_g2p_advect_);
    VkDescriptorSet g2p_sets[2] = {desc_sets_[sim_set_idx_], ds_raster};
    vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, g2p_pipeline_layout_,
                            0, 2, g2p_sets, 0, nullptr);
    vkCmdDispatch(cmd, px, 1, 1);
    ctx_->compute_barrier(cmd);
    ctx_->write_timestamp(cmd, frame_slot, TS_G2P_ADVECT_END);

    // 7. Grid-only stats reduction (pass 1; particle pass 0 was fused into g2p_advect!)
    if (run_stats) {
        vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipeline_layout_,
                                0, 1, &desc_sets_[sim_set_idx_], 0, nullptr);
        vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_COMPUTE, pipe_stats_reduce_);
        sim_abi::SimPushConstants pc1{1, 0, 0.0f, 0.0f};
        vkCmdPushConstants(cmd, pipeline_layout_, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(pc1), &pc1);
        vkCmdDispatch(cmd, cx, 1, 1);

        VkBufferMemoryBarrier bmb{};
        bmb.sType = VK_STRUCTURE_TYPE_BUFFER_MEMORY_BARRIER;
        bmb.srcAccessMask = VK_ACCESS_SHADER_WRITE_BIT;
        bmb.dstAccessMask = VK_ACCESS_TRANSFER_READ_BIT;
        bmb.srcQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
        bmb.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
        bmb.buffer = stats_buf_.buffer;
        bmb.size = sizeof(sim_abi::SimStats);
        vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT,
                             0, 0, nullptr, 1, &bmb, 0, nullptr);

        VkBufferCopy region{0, 0, sizeof(sim_abi::SimStats)};
        vkCmdCopyBuffer(cmd, stats_buf_.buffer, stats_readback_[frame_slot % 2u].buffer, 1, &region);
    }

    ctx_->compute_barrier(cmd);
    ctx_->write_timestamp(cmd, frame_slot, TS_STATS_REDUCE_END);
}

sim_abi::SimStats SimPipeline::read_stats(uint32_t frame_slot) const {
    sim_abi::SimStats out{};
    const auto& rb = stats_readback_[frame_slot % 2u];
    if (rb.mapped) {
        std::memcpy(&out, rb.mapped, sizeof(sim_abi::SimStats));
    }
    return out;
}
