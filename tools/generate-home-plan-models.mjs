import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const output = join(process.cwd(), 'assets', 'models');
mkdirSync(output, { recursive: true });

const materials = {
  floor: [0.81, 0.73, 0.62, 1],
  exterior: [0.94, 0.91, 0.85, 1],
  interior: [0.73, 0.61, 0.48, 1],
  accent: [0.18, 0.38, 0.32, 1],
  furniture: [0.43, 0.29, 0.20, 1],
};

// Measurements are metres. The roof is intentionally omitted so the plan can
// be explored from above in 3D and when placed in AR.
const boxes = [
  ['floor', 0, -0.12, 0, 12, 0.24, 9],
  ['exterior', 0, 1.25, -4.35, 12, 2.5, 0.3],
  ['exterior', 0, 1.25, 4.35, 12, 2.5, 0.3],
  ['exterior', -5.85, 1.25, 0, 0.3, 2.5, 9],
  ['exterior', 5.85, 1.25, 0, 0.3, 2.5, 9],
  ['interior', -1.4, 1.15, 0.9, 0.18, 2.3, 6.6],
  ['interior', 2.2, 1.15, -1.2, 0.18, 2.3, 6.3],
  ['interior', -3.6, 1.15, 1.8, 4.4, 2.3, 0.18],
  ['interior', 0.4, 1.15, -2.2, 3.4, 2.3, 0.18],
  ['accent', -3.5, 0.13, -2.1, 4.2, 0.05, 3.8],
  ['accent', 3.9, 0.13, 2.1, 3.3, 0.05, 4.0],
  ['furniture', -3.5, 0.48, -2.0, 2.8, 0.48, 1.5],
  ['furniture', 0.3, 0.42, 2.1, 2.1, 0.42, 1.0],
  ['furniture', 3.8, 0.38, -2.6, 2.4, 0.38, 1.5],
  ['furniture', 3.9, 0.35, 2.3, 2.0, 0.35, 2.3],
];

const faces = [
  [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]],
  [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]],
  [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], [0, 1, 0]],
  [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, -1, 0]],
  [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, 0, 0]],
  [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, 0, 0]],
];

function cubeData(group) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vertex = 0;
  group.forEach(([, x, y, z, width, height, depth]) => {
    faces.forEach(([a, b, c, d, normal]) => {
      [a, b, c, d].forEach(([px, py, pz]) => {
        positions.push(x + (px * width) / 2, y + (py * height) / 2, z + (pz * depth) / 2);
        normals.push(...normal);
      });
      indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
      vertex += 4;
    });
  });
  return { positions, normals, indices };
}

function pad4(length) { return (4 - (length % 4)) % 4; }
function chunk(type, body) {
  const padding = Buffer.alloc(pad4(body.length), 0x20);
  const header = Buffer.alloc(8);
  header.writeUInt32LE(body.length + padding.length, 0);
  header.write(type, 4, 4, 'ascii');
  return Buffer.concat([header, body, padding]);
}

const binaryParts = [];
const bufferViews = [];
const accessors = [];
const primitives = [];
let offset = 0;
function addBuffer(buffer, target) {
  const padding = Buffer.alloc(pad4(offset), 0);
  if (padding.length) { binaryParts.push(padding); offset += padding.length; }
  const index = bufferViews.length;
  bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buffer.length, target });
  binaryParts.push(buffer);
  offset += buffer.length;
  return index;
}
function addAccessor(view, type, count, componentType, min, max) {
  const index = accessors.length;
  accessors.push({ bufferView: view, componentType, count, type, ...(min ? { min } : {}), ...(max ? { max } : {}) });
  return index;
}

Object.keys(materials).forEach((materialName, materialIndex) => {
  const data = cubeData(boxes.filter(([name]) => name === materialName));
  if (!data.positions.length) return;
  const positions = Buffer.from(new Float32Array(data.positions).buffer);
  const normals = Buffer.from(new Float32Array(data.normals).buffer);
  const indices = Buffer.from(new Uint16Array(data.indices).buffer);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < data.positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], data.positions[i + axis]);
      max[axis] = Math.max(max[axis], data.positions[i + axis]);
    }
  }
  const position = addAccessor(addBuffer(positions, 34962), 'VEC3', data.positions.length / 3, 5126, min, max);
  const normal = addAccessor(addBuffer(normals, 34962), 'VEC3', data.normals.length / 3, 5126);
  const index = addAccessor(addBuffer(indices, 34963), 'SCALAR', data.indices.length, 5123);
  primitives.push({ attributes: { POSITION: position, NORMAL: normal }, indices: index, material: materialIndex });
});

const binary = Buffer.concat(binaryParts);
const gltf = {
  asset: { version: '2.0', generator: 'Home Visualizer plan generator' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: 'Modern courtyard home plan', mesh: 0 }],
  meshes: [{ name: 'Modern courtyard home plan', primitives }],
  materials: Object.entries(materials).map(([name, color]) => ({
    name,
    pbrMetallicRoughness: { baseColorFactor: color, metallicFactor: 0, roughnessFactor: 0.8 },
  })),
  buffers: [{ byteLength: binary.length }],
  bufferViews,
  accessors,
};
const json = Buffer.from(JSON.stringify(gltf), 'utf8');
const glb = Buffer.concat([
  Buffer.from([0x67, 0x6c, 0x54, 0x46, 0x02, 0, 0, 0, 0, 0, 0, 0]),
  chunk('JSON', json),
  chunk('BIN\0', binary),
]);
glb.writeUInt32LE(glb.length, 8);
writeFileSync(join(output, 'modern-courtyard-home.glb'), glb);

const usdColor = ([r, g, b]) => `(${r}, ${g}, ${b})`;
const usdBoxes = Object.entries(materials).map(([materialName, color]) => {
  const material = materialName[0].toUpperCase() + materialName.slice(1);
  const shapeLines = boxes.filter(([name]) => name === materialName).map(([, x, y, z, width, height, depth], index) => `
  def Xform "${material}${index + 1}" {
    double3 xformOp:translate = (${x}, ${y}, ${z})
    double3 xformOp:scale = (${width}, ${height}, ${depth})
    uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:scale"]
    def Cube "Shape" (
      prepend apiSchemas = ["MaterialBindingAPI"]
    ) {
      double size = 1
      rel material:binding = </HomePlan/Looks/${material}>
    }
  }`).join('');
  return `  def Material "${material}" {
    token outputs:surface.connect = </HomePlan/Looks/${material}/Surface.outputs:surface>
    def Shader "Surface" {
      uniform token info:id = "UsdPreviewSurface"
      color3f inputs:diffuseColor = ${usdColor(color)}
      float inputs:opacity = 1
      float inputs:ior = 1.5
      float inputs:metallic = 0
      float inputs:roughness = 0.8
      token outputs:surface
    }
  }
${shapeLines}`;
}).join('\n');
const usda = `#usda 1.0
(
  defaultPrim = "HomePlan"
  metersPerUnit = 1
  upAxis = "Y"
)

def Xform "HomePlan" {
  def Scope "Looks" {
${usdBoxes}
  }
}
`;

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeUsdz(filename, contents) {
  const name = Buffer.from(filename);
  const data = Buffer.from(contents, 'utf8');
  // USDZ is an uncompressed ZIP. The extra field aligns file data to 64 bytes.
  const localHeaderSize = 30 + name.length;
  const extraLength = (64 - (localHeaderSize % 64)) % 64;
  const local = Buffer.alloc(localHeaderSize + extraLength);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26); local.writeUInt16LE(extraLength, 28); name.copy(local, 30);
  const central = Buffer.alloc(46 + name.length + extraLength);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc32(data), 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28); central.writeUInt16LE(extraLength, 30); name.copy(central, 46);
  const centralOffset = local.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length, 12); end.writeUInt32LE(centralOffset, 16);
  return Buffer.concat([local, data, central, end]);
}
writeFileSync(join(output, 'modern-courtyard-home.usdz'), makeUsdz('modern-courtyard-home.usda', usda));

console.log('Created assets/models/modern-courtyard-home.glb and .usdz');
