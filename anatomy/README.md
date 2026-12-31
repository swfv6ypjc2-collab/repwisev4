# Anatomy integration boundary

The active viewer uses the unchanged GLB from REPWISE-anatomy-v32-WIP-r4.zip.
It is provisional and is not Claude's final handoff. The source archive remains
outside this repository. The old root anatomy.js and repwise_grouped_muscles.glb
are retained as a historical fallback and are not loaded by index.html.

## Components

- model.glb is the supplied r4 geometry, SHA-256
  b5dce18cd6f0b1731a6d931f201690949c246f8c153243d24856840a3936293b.
- viewer.js derives from r4 anatomy.js. It provides WebGL rendering, rotation,
  camera framing, group and subdivision selection. It points at model.glb,
  keeps Home whole-group-only, and displays the staging source label.
- anatomy-registry.json is the application-side ID contract.
- The application supplies recovery through RX_RECOVERY_FOR_ANATOMY and
  qualitative logged targets through RX_HEAD_DETAIL. The viewer must never
  substitute a group percentage for an individual head estimate.
- A3D.mount(element, data, worked, onSelect) is the rendering entry point.
  The optional worked map is keyed by parent group.

## Final handoff procedure

1. Work in a separate copy. Preserve the received archive and record its hash.
2. Review only the anatomy files and the supplied ID manifest. Compare mesh
   names, stable IDs, parent groups, coordinates, materials and animation clips.
3. Replace the model and adapt viewer.js only as needed. Keep all application
   screens, data storage, PWA logic and catalog IDs intact.
4. Update the registry and catalog mapping review only for verified IDs. Mark
   unsupported heads unavailable. Do not infer numerical activation.
5. Update the service-worker build and asset list, deployment copy step and
   model hash test. Run regression and browser tests, then verify offline use
   and physical Safari separately.

## Known r4 limitations

The GLB has 34 meshes, 33 selectable IDs, one material and no glTF animation
clips. Camera motion is implemented in JavaScript. Surfaces cover both sides;
the viewer frames a side without separate left/right mesh IDs. Some boundaries
are approximations. The calf split is a viewer-only triangle partition, not a
separate supplied mesh. Deep structures listed in the viewer have no surface.
Head-level numerical recovery and activation data are unavailable.
