#pragma once

#include "sim_shared.h"
#include "vk_context.hpp"

#include <cstdint>

class SimPipeline {
public:
    SimPipeline() = default;
    ~SimPipeline();

    SimPipeline(const SimPipeline&) = delete;
    SimPipeline& operator=(const SimPipeline&) = delete;

    void init(const VkContext& ctx, uint32_t num_particles);
    // Called after Renderer creates dsl_raster so g2p_advect can bind Set 1 (raster_vis + raster_thick)
    void init_g2p_pipeline(VkDescriptorSetLayout dsl_raster);
    void destroy();

    // Pure-GPU initialization of all particles and 3D grid (zero CPU physics loops)
    void reset(const sim_abi::SimUBO& initial_ubo);

    // Records all simulation compute passes (including fused G2P + 8M raster + pass-0 stats)
    void record_step(VkCommandBuffer cmd,
                     uint32_t frame_slot,
                     const sim_abi::SimUBO& ubo,
                     uint32_t mg_cycles,
                     float sor_omega,
                     bool run_stats,
                     VkDescriptorSet ds_raster,
                     bool fused_raster,
                     bool flip_z_order);

    // Call after renderer has recorded pack_volume/composite passes for the current frame
    void advance_ping_pong() { sim_set_idx_ ^= 1u; }

    // Reads the latest GPU-reduced telemetry struct for frame_slot (call after fence wait)
    sim_abi::SimStats read_stats(uint32_t frame_slot) const;

    VkDescriptorSetLayout sim_set_layout() const { return set_layout_; }
    VkDescriptorSet current_sim_set() const { return desc_sets_[sim_set_idx_]; }
    uint32_t current_set_idx() const { return sim_set_idx_; }
    uint32_t num_particles() const { return num_particles_; }

private:
    VkPipeline create_compute_pipeline(const std::string& spv_rel_path, VkPipelineLayout layout);

    const VkContext* ctx_ = nullptr;
    uint32_t num_particles_ = sim_abi::DEFAULT_PARTICLES;
    uint32_t sim_set_idx_ = 0;

    VkDescriptorSetLayout set_layout_ = VK_NULL_HANDLE;
    VkPipelineLayout pipeline_layout_ = VK_NULL_HANDLE;
    VkPipelineLayout g2p_pipeline_layout_ = VK_NULL_HANDLE;
    VkDescriptorPool desc_pool_ = VK_NULL_HANDLE;
    VkDescriptorSet desc_sets_[2] = {VK_NULL_HANDLE, VK_NULL_HANDLE};

    // GPU buffers (v3: FP16 vel_aux + FP16 grid SSBOs + 4-level MG + double-buffered UBO/stats)
    VkBufferResource sim_ubo_[2]{};
    VkBufferResource pos_aux_{};
    VkBufferResource vel_aux_{}; // f16vec4[N] (64 MB)
    VkBufferResource p2g_accum_{};
    VkBufferResource grid_fluid_vel_{};
    VkBufferResource grid_air_a_{};
    VkBufferResource grid_air_b_{};
    VkBufferResource grid_mac_old_{};
    VkBufferResource grid_mac_new_{};
    VkBufferResource grid_pressure_{};
    VkBufferResource grid_pressure_rhs_{};
    VkBufferResource stats_buf_{};
    VkBufferResource stats_readback_[2]{};
    VkBufferResource mg_p_coarse_{};
    VkBufferResource mg_rhs_coarse_{};

    // Compute pipelines (100% SPIR-V)
    VkPipeline pipe_init_particles_      = VK_NULL_HANDLE;
    VkPipeline pipe_init_grid_           = VK_NULL_HANDLE;
    VkPipeline pipe_p2g_                 = VK_NULL_HANDLE;
    VkPipeline pipe_grid_normalize_air_  = VK_NULL_HANDLE;
    VkPipeline pipe_pressure_divergence_ = VK_NULL_HANDLE;
    VkPipeline pipe_mg_smooth_           = VK_NULL_HANDLE;
    VkPipeline pipe_mg_restrict_         = VK_NULL_HANDLE;
    VkPipeline pipe_mg_prolong_          = VK_NULL_HANDLE;
    VkPipeline pipe_grid_project_couple_ = VK_NULL_HANDLE;
    VkPipeline pipe_g2p_advect_          = VK_NULL_HANDLE;
    VkPipeline pipe_stats_reduce_        = VK_NULL_HANDLE;
};
