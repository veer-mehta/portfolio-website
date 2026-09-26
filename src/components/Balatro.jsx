import { Renderer, Program, Mesh, Triangle } from 'ogl';
import { useEffect, useRef } from 'react';
import './Balatro.css';

function hexToVec4(hex) {
  let hexStr = hex.replace('#', '');
  let r = 0,
    g = 0,
    b = 0,
    a = 1;
  if (hexStr.length === 6) {
    r = parseInt(hexStr.slice(0, 2), 16) / 255;
    g = parseInt(hexStr.slice(2, 4), 16) / 255;
    b = parseInt(hexStr.slice(4, 6), 16) / 255;
  } else if (hexStr.length === 8) {
    r = parseInt(hexStr.slice(0, 2), 16) / 255;
    g = parseInt(hexStr.slice(2, 4), 16) / 255;
    b = parseInt(hexStr.slice(4, 6), 16) / 255;
    a = parseInt(hexStr.slice(6, 8), 16) / 255;
  }
  return [r, g, b, a];
}

const vertexShader = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

const fragmentShader = `
precision highp float;

#define PI 3.14159265359

uniform float iTime;
uniform vec3 iResolution;
uniform float uSpinRotation;
uniform float uSpinSpeed;
uniform vec2 uOffset;
uniform vec4 uColor1;
uniform vec4 uColor2;
uniform vec4 uColor3;
uniform float uContrast;
uniform float uLighting;
uniform float uSpinAmount;
uniform float uPixelFilter;
uniform float uSpinEase;
uniform bool uIsRotate;
uniform vec2 uMouse;

varying vec2 vUv;

vec4 effect(vec2 screenSize, vec2 screen_coords) {
    float pixel_size = length(screenSize.xy) / uPixelFilter;
    vec2 uv = (floor(screen_coords.xy * (1.0 / pixel_size)) * pixel_size - 0.5 * screenSize.xy) / length(screenSize.xy) - uOffset;
    float uv_len = length(uv);
    
    float speed = (uSpinRotation * uSpinEase * 0.2);
    if(uIsRotate){
       speed = iTime * speed;
    }
    speed += 302.2;
    
    float mouseInfluence = (uMouse.x * 2.0 - 1.0);
    speed += mouseInfluence * 0.1;
    
    float new_pixel_angle = atan(uv.y, uv.x) + speed - uSpinEase * 20.0 * (uSpinAmount * uv_len + (1.0 - uSpinAmount));
    vec2 mid = (screenSize.xy / length(screenSize.xy)) / 2.0;
    uv = (vec2(uv_len * cos(new_pixel_angle) + mid.x, uv_len * sin(new_pixel_angle) + mid.y) - mid);
    
    uv *= 30.0;
    float baseSpeed = iTime * uSpinSpeed;
    speed = baseSpeed + mouseInfluence * 2.0;
    
    vec2 uv2 = vec2(uv.x + uv.y);
    
    for(int i = 0; i < 5; i++) {
        uv2 += sin(max(uv.x, uv.y)) + uv;
        uv += 0.5 * vec2(
            cos(5.1123314 + 0.353 * uv2.y + speed * 0.131121),
            sin(uv2.x - 0.113 * speed)
        );
        uv -= cos(uv.x + uv.y) - sin(uv.x * 0.711 - uv.y);
    }
    
    float contrast_mod = (0.25 * uContrast + 0.5 * uSpinAmount + 1.2);
    float paint_res = min(2.0, max(0.0, length(uv) * 0.035 * contrast_mod));
    float c1p = max(0.0, 1.0 - contrast_mod * abs(1.0 - paint_res));
    float c2p = max(0.0, 1.0 - contrast_mod * abs(paint_res));
    float c3p = 1.0 - min(1.0, c1p + c2p);
    float light = (uLighting - 0.2) * max(c1p * 5.0 - 4.0, 0.0) + uLighting * max(c2p * 5.0 - 4.0, 0.0);
    
    vec4 col = (0.3 / uContrast) * uColor1 + (1.0 - 0.3 / uContrast) * (uColor1 * c1p + uColor2 * c2p + vec4(c3p * uColor3.rgb, 1.0));
    col.rgb = clamp(col.rgb + light, 0.0, 1.0);
    col.a = 1.0;
    return col;
}

void main() {
    vec2 uv = vUv * iResolution.xy;
    gl_FragColor = effect(iResolution.xy, uv);
}
`;

export default function Balatro({
  // Defaults mirror the call site in Projects.jsx: the #projects accent, a
  // deep blue at comparable luminance, and the page black as the floor.
  color1 = '#d9534f',
  color2 = '#1B4A73',
  color3 = '#0a0e0c',
  active = true,
  fadeMs = 500
}) {
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const activeRef = useRef(active);
  const fadeRef = useRef(fadeMs);
  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { fadeRef.current = fadeMs; }, [fadeMs]);

  // Builds the WebGL side once, then hands back nothing but a way to run and
  // park it. React only ever sets the switch; the loop and the global
  // listeners live and die with it. The colors are in the deps because the
  // fragment shader uniforms are set from them at init; if they change we
  // tear down and rebuild.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new Renderer({
      alpha: false,
      premultipliedAlpha: false,
      dpr: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
    });
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 1);

    let program;

    function resize() {
      if (!container) return;
      renderer.setSize(container.offsetWidth, container.offsetHeight);
      if (program) {
        program.uniforms.iResolution.value = [gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height];
      }
    }

    const geometry = new Triangle(gl);
    program = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        iTime: { value: 0 },
        iResolution: {
          value: [gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height]
        },
        uSpinRotation: { value: -2.0 },
        uSpinSpeed: { value: 7.0 },
        uOffset: { value: [0.0, 0.0] },
        uColor1: { value: hexToVec4(color1) },
        uColor2: { value: hexToVec4(color2) },
        uColor3: { value: hexToVec4(color3) },
        uContrast: { value: 3.5 },
        uLighting: { value: 0.4 },
        uSpinAmount: { value: 0.25 },
        uPixelFilter: { value: 745.0 },
        uSpinEase: { value: 1.0 },
        uIsRotate: { value: false },
        uMouse: { value: [0.5, 0.5] }
      }
    });

    const mesh = new Mesh(gl, { geometry, program });

    let animationFrameId = 0;
    let releaseId = 0;
    let last = 0;
    let elapsed = 0;
    let running = false;

    function drawFrame(time) {
      // The clock only moves while we are drawing. An idle background is
      // parked where it stopped, so re-entry resumes the same pattern
      // rather than teleporting it forward.
      if (last) elapsed += Math.min(time - last, 100) / 1000;
      last = time;
      program.uniforms.iTime.value = elapsed;
      renderer.render({ scene: mesh });
    }

    function frame(time) {
      animationFrameId = requestAnimationFrame(frame);
      drawFrame(time);
    }

    function start() {
      if (animationFrameId) return;
      // No delta to bank across the gap we just sat out.
      last = 0;
      // One frame up front, so a background fading up already has real
      // pixels underneath it instead of a blank canvas.
      drawFrame(performance.now());
      animationFrameId = requestAnimationFrame(frame);
    }

    function stop() {
      if (!animationFrameId) return;
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
      last = 0;
    }

    function handleMouseMove(e) {
      const x = e.clientX / window.innerWidth;
      const y = 1.0 - (e.clientY / window.innerHeight);
      program.uniforms.uMouse.value = [x, y];
    }

    function setRunning(next) {
      if (next === running) return;
      running = next;
      clearTimeout(releaseId);
      releaseId = 0;
      if (next) {
        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        start();
      } else {
        window.removeEventListener('resize', resize);
        window.removeEventListener('mousemove', handleMouseMove);
        // Still fading out, still on screen. Keep drawing until the fade is
        // over so it dissolves away rather than freezing mid-frame.
        releaseId = setTimeout(stop, fadeRef.current);
      }
    }

    engineRef.current = setRunning;
    container.appendChild(gl.canvas);
    setRunning(activeRef.current);

    return () => {
      clearTimeout(releaseId);
      stop();
      engineRef.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      if (gl.canvas && gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [color1, color2, color3]);

  // The prop is the switch, nothing more: it says whether this background is
  // the one on screen, and the engine handles the rest of the timing.
  useEffect(() => {
    if (engineRef.current) engineRef.current(active);
  }, [active]);

  return <div ref={containerRef} className="balatro-container" />;
}
