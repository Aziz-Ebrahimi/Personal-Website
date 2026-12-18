import * as THREE from 'three';
import type { SensingMode } from './RemoteSensingPanel';

// All four views share the same instanced plot. The colors are illustrative,
// so the vegetation index is a simulated spatial pattern, not measured NDVI.
export const layerIndex: Record<SensingMode, number> = { rgb: 0, multispectral: 1, hyperspectral: 2, lidar: 3 };

export function createSensingLayer() {
    const layer = { value: 0 };
    const swathZ = { value: 0 };

    function apply(material: THREE.MeshStandardMaterial) {
        material.onBeforeCompile = shader => {
            shader.uniforms.layer = layer;
            shader.uniforms.swathZ = swathZ;
            shader.vertexShader = 'varying vec3 plotPosition;\n' + shader.vertexShader.replace(
                '#include <project_vertex>',
                `#include <project_vertex>
                vec4 plotVertex = vec4(transformed, 1.);
                #ifdef USE_INSTANCING
                    plotVertex = instanceMatrix * plotVertex;
                #endif
                plotPosition = (modelMatrix * plotVertex).xyz;`
            );
            // Apply the display palette in sRGB so that it matches the SVG scale.
            shader.fragmentShader = `
                uniform int layer;
                uniform float swathZ;
                varying vec3 plotPosition;
                vec3 spectrum(float t) {
                    return clamp(1.5 - abs(4. * t - vec3(3., 2., 1.)), 0., 1.);
                }
            ` + shader.fragmentShader.replace('#include <colorspace_fragment>', `
                #include <colorspace_fragment>
                vec3 p = plotPosition;
                float shade = .72 + .28 * gl_FragColor.g;
                if (layer == 1 && p.y > 2.) {
                    float vigor = .5 + .27*sin(.091*p.x + .04*p.z) + .23*cos(.14*p.z);
                    vec3 low = vec3(.86, .22, .09), mid = vec3(1., .88, .26), high = vec3(.01, .54, .25);
                    gl_FragColor.rgb = shade * mix(mix(low, mid, min(2.*vigor,1.)), high, max(2.*vigor-1.,0.));
                } else if (layer == 2) {
                    float t = (p.z - swathZ) / 24. + .5;
                    gl_FragColor.rgb = (t >= 0. && t <= 1.) ? shade * spectrum(t) : gl_FragColor.rgb * .72;
                } else if (layer == 3) {
                    gl_FragColor.rgb = shade * spectrum(clamp(p.y / 30., 0., 1.));
                }
            `);
        };
    }
    return { layer, swathZ, apply };
}
