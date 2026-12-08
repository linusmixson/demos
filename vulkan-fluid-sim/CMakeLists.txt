cmake_minimum_required(VERSION 3.22)
project(vulkan_fluid_8m LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(NOT CMAKE_BUILD_TYPE)
    set(CMAKE_BUILD_TYPE Release CACHE STRING "Build type" FORCE)
endif()

# Include Homebrew search paths on macOS Apple Silicon
list(APPEND CMAKE_PREFIX_PATH
    "/opt/homebrew"
    "/opt/homebrew/opt/sdl3"
    "/opt/homebrew/opt/vulkan-loader"
    "/opt/homebrew/opt/vulkan-headers"
    "/opt/homebrew/opt/molten-vk"
    "/opt/homebrew/opt/shaderc"
)

find_package(Vulkan REQUIRED)
find_package(SDL3 REQUIRED)
find_package(ZLIB REQUIRED)

find_program(GLSLC_EXECUTABLE NAMES glslc HINTS /opt/homebrew/bin /opt/homebrew/opt/shaderc/bin REQUIRED)
message(STATUS "Found glslc: ${GLSLC_EXECUTABLE}")
message(STATUS "Found Vulkan: ${Vulkan_LIBRARIES} (include: ${Vulkan_INCLUDE_DIRS})")

# -----------------------------------------------------------------------------
# Shader compilation (GLSL -> SPIR-V via glslc, Vulkan 1.2 + FP16 + Subgroups)
# -----------------------------------------------------------------------------
set(SHADER_SRC_DIR "${CMAKE_SOURCE_DIR}/shaders")
set(SHADER_BIN_DIR "${CMAKE_BINARY_DIR}/shaders")
set(SHADER_COMMON_HEADER "${SHADER_SRC_DIR}/common/sim_shared.glsl")

set(SIM_SHADERS
    sim/init_particles.comp
    sim/init_grid.comp
    sim/p2g.comp
    sim/grid_normalize_air.comp
    sim/pressure_divergence.comp
    sim/mg_smooth.comp
    sim/mg_restrict.comp
    sim/mg_prolong.comp
    sim/grid_project_couple.comp
    sim/g2p_advect.comp
    sim/stats_reduce.comp
    sim/sort_hist.comp
    sim/sort_scan_blocks.comp
    sim/sort_scan_top.comp
    sim/sort_scatter.comp
    sim/resample_particles.comp
    sim/portal_emit.comp
    sim/portal_compact.comp
)

set(RENDER_SHADERS
    render/pack_volume.comp
    render/particle_raster.comp
    render/thick_blur.comp
    render/depth_smooth.comp
    render/air_raymarch.comp
    render/fluid_composite.vert
    render/fluid_composite.frag
)

set(ALL_SHADERS ${SIM_SHADERS} ${RENDER_SHADERS})
set(COMPILED_SPVS "")

file(GLOB_RECURSE EXTRA_GLSL_INCLUDES
    "${SHADER_SRC_DIR}/common/*.glsl"
    "${SHADER_SRC_DIR}/sim/*.glsl"
    "${SHADER_SRC_DIR}/render/*.glsl"
)

foreach(SHADER_REL ${ALL_SHADERS})
    set(SHADER_SRC "${SHADER_SRC_DIR}/${SHADER_REL}")
    set(SHADER_SPV "${SHADER_BIN_DIR}/${SHADER_REL}.spv")
    get_filename_component(SHADER_OUT_DIR "${SHADER_SPV}" DIRECTORY)

    add_custom_command(
        OUTPUT "${SHADER_SPV}"
        COMMAND ${CMAKE_COMMAND} -E make_directory "${SHADER_OUT_DIR}"
        COMMAND "${GLSLC_EXECUTABLE}"
            --target-env=vulkan1.2
            -O
            -I "${SHADER_SRC_DIR}/common"
            -I "${SHADER_SRC_DIR}/sim"
            -I "${SHADER_SRC_DIR}/render"
            -o "${SHADER_SPV}"
            "${SHADER_SRC}"
        DEPENDS "${SHADER_SRC}" "${SHADER_COMMON_HEADER}" ${EXTRA_GLSL_INCLUDES}
        COMMENT "Compiling GLSL -> SPIR-V: ${SHADER_REL}"
        VERBATIM
    )
    list(APPEND COMPILED_SPVS "${SHADER_SPV}")
endforeach()

add_custom_target(compile_shaders ALL DEPENDS ${COMPILED_SPVS})

# -----------------------------------------------------------------------------
# Host executable (pure Vulkan dispatch harness; zero CPU physics)
# -----------------------------------------------------------------------------
add_executable(vulkan_fluid_8m
    src/main.cpp
    src/vk_context.cpp
    src/sim_pipeline.cpp
    src/renderer.cpp
)

add_dependencies(vulkan_fluid_8m compile_shaders)

target_include_directories(vulkan_fluid_8m PRIVATE
    "${CMAKE_SOURCE_DIR}/include"
    "${CMAKE_SOURCE_DIR}/src"
)

target_compile_definitions(vulkan_fluid_8m PRIVATE
    SHADER_DIR="${SHADER_BIN_DIR}"
)

target_compile_options(vulkan_fluid_8m PRIVATE
    -Wall -Wextra -Wpedantic
    -Wno-gnu-anonymous-struct
    -Wno-nested-anon-types
)

target_link_libraries(vulkan_fluid_8m PRIVATE
    Vulkan::Vulkan
    SDL3::SDL3
    ZLIB::ZLIB
)

if(APPLE)
    set_target_properties(vulkan_fluid_8m PROPERTIES
        BUILD_RPATH "/opt/homebrew/lib;/opt/homebrew/opt/vulkan-loader/lib;/opt/homebrew/opt/molten-vk/lib;/opt/homebrew/opt/sdl3/lib"
        INSTALL_RPATH "/opt/homebrew/lib;/opt/homebrew/opt/vulkan-loader/lib;/opt/homebrew/opt/molten-vk/lib;/opt/homebrew/opt/sdl3/lib"
    )
endif()
