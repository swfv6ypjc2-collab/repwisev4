const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync(path.join(__dirname, '..', 'anatomy', 'viewer.js'), 'utf8');
const glb = fs.readFileSync(path.join(__dirname, '..', 'repwise_grouped_muscles.glb'));
assert.equal(glb.readUInt32LE(0), 0x46546c67, 'bundled model has a GLB header');
const jsonLength = glb.readUInt32LE(12);
const model = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength).replace(/[\u0000\s]+$/, ''));
const meshDepth = name => {
  const mesh = model.meshes.find(x => x.name === name);
  const accessor = model.accessors[mesh.primitives[0].attributes.POSITION];
  const view = model.bufferViews[accessor.bufferView];
  const start = 20 + jsonLength + 8 + (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const stride = view.byteStride || 12;
  const values = [];
  for (let i = 0; i < accessor.count; i++) values.push(glb.readFloatLE(start + i * stride + 8));
  return { min: Math.min(...values), max: Math.max(...values) };
};
assert.ok(meshDepth('CHEST_UPPER').max > 0, 'chest is on the model +Z anterior side');
assert.ok(meshDepth('TRAPS_MIDDLE').max < 0, 'trapezius is on the model -Z posterior side');
const context = { window: {}, TextDecoder };
vm.runInNewContext(source, context, { filename: 'anatomy.js' });
const audit = context.window.REPWISE_ANATOMY_AUDIT;
assert.ok(audit, 'anatomy audit hooks are initialized');

// The supplied GLB stores anterior chest vertices at positive Z and posterior
// back vertices at negative Z. The front-facing surface must win at yaw 0.
assert.equal(audit.isNearerDepth(0.1421, -0.1203), true, 'anterior surface wins from the front');
assert.equal(audit.isNearerDepth(-0.1203, 0.1421), false, 'posterior surface cannot cover anterior surface');
assert.ok(source.includes('gl_Position=vec4(q.x*uAspect*uZoom,q.y*uZoom,-q.z*.42,1.0)'), 'renderer maps model +Z to near depth');
assert.match(source, /if\(isNearerDepth\(z,best\)\)/, 'mesh hit testing uses the renderer depth order');
const modelArray = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength);
const parsed = audit.parseGLB(modelArray);
const samplePoint = (group, yaw) => {
  const mesh = parsed.meshes.find(x => x.group === group);
  const c = Math.cos(yaw), s = Math.sin(yaw), aspect = 0.82;
  let best = -Infinity, point = null;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const verts = [0, 1, 2].map(n => {
      const k = mesh.indices[i + n] * 3, px = mesh.positions[k], py = mesh.positions[k + 1], pz = mesh.positions[k + 2];
      return { x: (c * px + s * pz) * aspect, y: py, z: -s * px + c * pz };
    });
    const z = verts.reduce((sum, v) => sum + v.z / 3, 0);
    if (z > best) { best = z; point = { x: verts.reduce((sum, v) => sum + v.x / 3, 0), y: verts.reduce((sum, v) => sum + v.y / 3, 0) }; }
  }
  return point;
};
assert.equal(audit.groupOf(audit.pickProjectedMesh(parsed.meshes, samplePoint('chest_upper', 0).x, samplePoint('chest_upper', 0).y, 0.82, 0)), 'chest', 'front chest geometry selects Chest');
assert.equal(audit.groupOf(audit.pickProjectedMesh(parsed.meshes, samplePoint('traps_middle', Math.PI).x, samplePoint('traps_middle', Math.PI).y, 0.82, Math.PI)), 'traps', 'back trapezius geometry selects Traps');
assert.equal(audit.settleYaw(Math.PI / 2 + 0.05), Math.PI / 2, 'rotation settles when already near a quarter-turn');
assert.equal(audit.settleYaw(0.25), 0.25, 'rotation remains free when not near a viewing angle');
assert.equal(audit.settleYaw(-0.03), 0, 'rotation settles smoothly toward the front view');
console.log('11/11 anatomy depth and rotation checks passed.');
