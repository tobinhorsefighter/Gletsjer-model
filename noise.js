/* Fast deterministic 2D/3D Gradient Noise & fBm for Alpine topography */
window.GlacierSim = window.GlacierSim || {};

(function (GS) {
  function createNoise(seed) {
    let s = (seed || 1337) >>> 0;
    function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    }

    const perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    const grad2 = [
      [1, 1], [-1, 1], [1, -1], [-1, -1],
      [1, 0], [-1, 0], [0, 1], [0, -1]
    ];

    function fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    function lerp(a, b, t) {
      return a + t * (b - a);
    }

    function noise2D(x, y) {
      const X = Math.floor(x) & 255;
      const Y = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = fade(xf);
      const v = fade(yf);

      const aa = perm[perm[X] + Y] & 7;
      const ab = perm[perm[X] + Y + 1] & 7;
      const ba = perm[perm[X + 1] + Y] & 7;
      const bb = perm[perm[X + 1] + Y + 1] & 7;

      const x1 = lerp(
        grad2[aa][0] * xf + grad2[aa][1] * yf,
        grad2[ba][0] * (xf - 1) + grad2[ba][1] * yf,
        u
      );
      const x2 = lerp(
        grad2[ab][0] * xf + grad2[ab][1] * (yf - 1),
        grad2[bb][0] * (xf - 1) + grad2[bb][1] * (yf - 1),
        u
      );
      return lerp(x1, x2, v);
    }

    function fbm(x, y, octaves, lacunarity, gain) {
      octaves = octaves || 5;
      lacunarity = lacunarity || 2.05;
      gain = gain || 0.5;
      let amp = 0.5;
      let freq = 1.0;
      let sum = 0.0;
      let norm = 0.0;
      for (let i = 0; i < octaves; i++) {
        sum += amp * noise2D(x * freq, y * freq);
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return sum / norm;
    }

    function ridged(x, y, octaves) {
      octaves = octaves || 4;
      let amp = 0.5;
      let freq = 1.0;
      let sum = 0.0;
      let norm = 0.0;
      for (let i = 0; i < octaves; i++) {
        const n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
        sum += amp * n * n;
        norm += amp;
        freq *= 2.12;
        amp *= 0.48;
      }
      return sum / norm;
    }

    return { noise2D, fbm, ridged, rand };
  }

  GS.Noise = createNoise(42079);
  GS.createNoise = createNoise;
})(window.GlacierSim);
