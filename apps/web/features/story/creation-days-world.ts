import * as T from 'three';
import type { Appearance, AvatarConfig } from '../journey/domain/traveler';
import type { CreationMarker } from './creation-days';
import { walkDayOne } from './creation-day-one-world';
import { addCreationSky, addCreationWater } from './creation-scenery-shaders';
import { addCreationTerrain, addCreationVegetation } from './creation-scenery-terrain';

export const CREATION_DAY_SCENES = {
  2: { sky: '#86c7e7', ground: '#d9c99d', accent: '#e3f5ff', source: 'Gênesis 1:6–8' },
  3: { sky: '#8ac7df', ground: '#926d48', accent: '#8ecb79', source: 'Gênesis 1:9–13' },
  4: { sky: '#111b3c', ground: '#665d58', accent: '#ffe7a0', source: 'Gênesis 1:14–19' },
  5: { sky: '#70b8d4', ground: '#c9b981', accent: '#f3d280', source: 'Gênesis 1:20–23' },
  6: { sky: '#d5a66c', ground: '#9a7146', accent: '#e7c98d', source: 'Gênesis 1:24–31' },
  7: { sky: '#a8c9c1', ground: '#84966d', accent: '#f0dfac', source: 'Gênesis 2:1–3' },
} as const;

export type CreationWorld = ReturnType<typeof buildCreationDaysWorld>;

export function markerPosition(point: CreationMarker['point']) {
  return { x: T.MathUtils.clamp((point.x - 50) * 0.11, -3.5, 3.5), z: -16 + (100 - point.y) * 0.14 };
}

export function buildCreationDaysWorld(
  day: 2 | 3 | 4 | 5 | 6 | 7,
  markers: readonly CreationMarker[],
  appearance: Appearance,
  identity: AvatarConfig | undefined,
  compact: boolean,
) {
  const spec = CREATION_DAY_SCENES[day];
  const scene = new T.Scene();
  scene.background = new T.Color(spec.sky);
  const fog = new T.FogExp2(day === 7 ? '#c2b294' : spec.sky, day === 4 ? 0.021 : 0.023);
  scene.fog = fog;
  const ambient = new T.HemisphereLight('#c7e2f7', spec.ground, 1.38);
  scene.add(ambient);
  const sun = new T.DirectionalLight(day === 4 ? '#d2dbff' : '#ffe1b7', day === 7 ? 3.05 : 2.6);
  sun.position.set(-11, day === 7 ? 9 : 14, 4);
  sun.target.position.set(0, 0, -10);
  sun.castShadow = !compact;
  sun.shadow.mapSize.setScalar(compact ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -18, far: 48 });
  sun.shadow.normalBias = 0.075;
  sun.shadow.bias = -0.0002;
  scene.add(sun, sun.target);
  const sky = addCreationSky(scene, day, compact);
  const terrain = addCreationTerrain(scene, day, compact);
  const water = day === 2 || day === 3 || day === 5 ? addCreationWater(scene, day, compact) : undefined;
  if (day === 2 && water) water.surface.position.y = 0.12;
  const vegetation = day === 3 || day >= 5 ? addCreationVegetation(scene, day as 3 | 5 | 6 | 7, compact) : undefined;
  if (day === 3) {
    terrain.ground.material.color.set('#728891');
    if (vegetation) {
      vegetation.groves.name = 'creation-day-3-groves';
      vegetation.groves.scale.y = .08;
    }
  }

  const animated: Array<{ object: T.Object3D; kind: 'bird' | 'fish' | 'plant' | 'orbit' | 'leg' | 'wing' | 'tail' | 'animal'; phase: number; baseY: number; baseX?: number; baseZ?: number; speed?: number; movement?: number; baseRotationY?: number; revealBand?: 'aquatic' | 'aerial' }> = [];
  let celestial: T.Group | undefined;
  let stars: T.Points<T.BufferGeometry, T.PointsMaterial> | undefined;
  let solarLuminary: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined;
  let lunarLuminary: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined;
  let aquaticLife: T.Group | undefined;
  let aerialLife: T.Group | undefined;
  let terrestrialLife: T.Group | undefined;
  let humanTableau: T.Group | undefined;
  const humanityFigures: T.Group[] = [];
  const material = (color: string, roughness = 0.78, emissive?: string) => new T.MeshStandardMaterial({ color, roughness, ...(emissive ? { emissive, emissiveIntensity: 0.36 } : {}) });
  const addMesh = (geometry: T.BufferGeometry, color: string, position: [number, number, number], scale: [number, number, number] = [1, 1, 1], parent: T.Object3D = scene, roughness = 0.78, emissive?: string) => {
    const object = new T.Mesh(geometry, material(color, roughness, emissive));
    object.position.set(...position); object.scale.set(...scale); object.castShadow = !compact; object.receiveShadow = true;
    parent.add(object); return object;
  };
  const groupAt = (x: number, y: number, z: number, parent: T.Object3D = scene) => {
    const group = new T.Group(); group.position.set(x, y, z); parent.add(group); return group;
  };
  let youngPlants: T.Group | undefined;
  if (day === 3) {
    const field = groupAt(0, 0, 0);
    field.name = 'creation-day-3-young-plants';
    field.scale.y = .04;
    youngPlants = field;
    const stemGeometry = new T.CylinderGeometry(0.035, 0.07, 1, 5);
    const stemMaterial = material('#54804b');
    const stemInstances = new T.InstancedMesh(stemGeometry, stemMaterial, 36);
    const leafGeometry = new T.SphereGeometry(0.25, 8, 6);
    const leaves = Array.from({ length: 4 }, (_, direction) => {
      const mesh = new T.InstancedMesh(leafGeometry, material('#6d9b52'), 36);
      mesh.userData.direction = direction;
      field.add(mesh);
      return mesh;
    });
    const matrixHelper = new T.Object3D();
    const leafTint = new T.Color();
    for (let i = 0; i < 36; i++) {
      const x = (i % 2 ? 1 : -1) * (1.8 + ((i * 2.73) % 2.1));
      const z = -22 + ((i * 3.17) % 28);
      const height = 0.8 + (i % 4) * 0.24;
      matrixHelper.position.set(x, height / 2, z); matrixHelper.scale.set(1, height, 1); matrixHelper.rotation.set(0, 0, 0); matrixHelper.updateMatrix();
      stemInstances.setMatrixAt(i, matrixHelper.matrix);
      for (let direction = 0; direction < leaves.length; direction++) {
        const angle = direction * Math.PI / 2;
        matrixHelper.position.set(x + Math.cos(angle) * 0.2, height * 0.55 + direction * 0.07, z + Math.sin(angle) * 0.2);
        matrixHelper.scale.set(0.38, 0.1, 0.16); matrixHelper.rotation.set(0, angle, 0); matrixHelper.updateMatrix();
        leaves[direction]!.setMatrixAt(i, matrixHelper.matrix);
        leaves[direction]!.setColorAt(i, leafTint.set(i % 5 === 0 ? '#d6a458' : '#6d9b52'));
      }
    }
    stemInstances.instanceMatrix.needsUpdate = true;
    field.add(stemInstances);
    for (const leaf of leaves) { leaf.instanceMatrix.needsUpdate = true; if (leaf.instanceColor) leaf.instanceColor.needsUpdate = true; }
    animated.push({ object: field, kind: 'plant', phase: 0, baseY: 0 });
  }
  if (day === 4) {
    const orbit = groupAt(0, 0, -27);
    orbit.name = 'creation-day-4-luminaries';
    celestial = orbit;
    orbit.position.y = 4.2;
    const solar = addMesh(new T.SphereGeometry(1.84, 32, 20), '#ffda81', [-5.7, -1.7, 0], [1, 1, 1], orbit, .62, '#ffb149');
    solar.name = 'creation-day-4-sun';
    solarLuminary = solar;
    solar.material.emissiveIntensity = 2.1;
    solar.castShadow = false;
    const lunar = addMesh(new T.SphereGeometry(1.23, 28, 18), '#b5c5e6', [6.5, .9, 0], [1, 1, 1], orbit, .93, '#6f8db2');
    lunar.name = 'creation-day-4-moon';
    lunarLuminary = lunar;
    lunar.material.bumpMap = terrain.relief;
    lunar.material.bumpScale = .22;
    lunar.castShadow = false;
    for (const [body, color, size] of [[solar, '#ffaf5b', 5.8], [lunar, '#a6c9f9', 3.7]] as const) {
      const halo = new T.Mesh(new T.PlaneGeometry(size, size), new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        uniforms: { tint: { value: new T.Color(color) } },
        vertexShader: 'varying vec2 p; void main(){ p=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec2 p; uniform vec3 tint; void main(){ gl_FragColor=vec4(tint,pow(1.-smoothstep(.14,.5,length(p)),2.)*.49); }',
      }));
      halo.position.copy(body.position);
      halo.position.z -= 1.9;
      orbit.add(halo);
    }
    const starPositions = new Float32Array((compact ? 165 : 290) * 3);
    for (let i = 0; i < starPositions.length; i += 3) {
      starPositions[i] = 61 * Math.sin(i * 1.913);
      starPositions[i + 1] = 5 + 32 * Math.abs(Math.sin(i * .071 + 3.2));
      starPositions[i + 2] = -68 + 17 * Math.sin(i * .729);
    }
    const starGeometry = new T.BufferGeometry();
    starGeometry.setAttribute('position', new T.BufferAttribute(starPositions, 3));
    stars = new T.Points(starGeometry, new T.PointsMaterial({ color: '#fff1ce', size: .115, transparent: true, opacity: .75, depthWrite: false, fog: false }));
    stars.name = 'creation-day-4-stars';
    scene.add(stars);
  }
  if (day === 5) {
    aquaticLife = groupAt(0, 0, 0);
    aquaticLife.name = 'creation-day-5-aquatic-life';
    aquaticLife.scale.setScalar(.015);
    aerialLife = groupAt(0, 0, 0);
    aerialLife.name = 'creation-day-5-aerial-life';
    aerialLife.scale.setScalar(.015);
    const body = new T.SphereGeometry(.26, 12, 8);
    const fin = new T.ConeGeometry(.24, .33, 3);
    for (let i = 0; i < (compact ? 12 : 20); i++) {
      const side = i % 2 ? -1 : 1;
      const fish = groupAt(side * (4.45 + (i % 5) * .75), -.33 - (i % 3) * .09, -4 - Math.floor(i / 4) * 2.7, aquaticLife);
      fish.scale.setScalar(.015);
      const color = i % 3 ? '#97d6cc' : '#e9a45a';
      addMesh(body, color, [0, 0, 0], [.78, .67, 1.67], fish, .28).castShadow = false;
      const tail = groupAt(0, 0, .37, fish);
      const blade = addMesh(fin, color, [0, 0, .15], [.32, 1, 1.3], tail);
      blade.rotation.x = -Math.PI / 2;
      blade.castShadow = false;
      const phase = i * 1.13 + (i % 3) * .22;
      animated.push({ object: tail, kind: 'tail', phase, baseY: 0, speed: .56 + (i % 5) * .055 });
      animated.push({ object: fish, kind: 'fish', phase, baseY: fish.position.y, baseX: fish.position.x, baseZ: fish.position.z, speed: .56 + (i % 5) * .055, movement: .78 + (i % 4) * .11, revealBand: 'aquatic' });
    }
    const feathers = new T.SphereGeometry(1, 10, 6);
    for (let i = 0; i < (compact ? 6 : 10); i++) {
      const bird = groupAt(-11 + i * 2.4, 3.6 + Math.sin(i * 1.4) * 1.1, -14 - (i % 3) * 4, aerialLife);
      bird.scale.setScalar(.015);
      addMesh(feathers, '#eee7d9', [0, 0, 0], [.16, .14, .43], bird).castShadow = false;
      addMesh(fin, '#c59354', [0, .04, -.43], [.32, .73, .25], bird).rotation.x = -Math.PI / 2;
      for (const side of [-1, 1]) {
        const wing = groupAt(side * .09, .02, 0, bird);
        const plume = addMesh(feathers, '#cfcac0', [side * .48, 0, .13], [.56, .046, .22], wing);
        plume.rotation.y = side * -.24;
        plume.castShadow = false;
        animated.push({ object: wing, kind: 'wing', phase: i * 1.07 + (i % 4) * .18, baseY: side, speed: .84 + (i % 4) * .045 });
      }
      animated.push({ object: bird, kind: 'bird', phase: i * 1.07 + (i % 4) * .18, baseY: bird.position.y, baseX: bird.position.x, baseZ: bird.position.z, speed: .27 + (i % 4) * .035, movement: .82 + (i % 3) * .12, revealBand: 'aerial' });
    }
  }
  if (day === 6) {
    terrestrialLife = groupAt(0, 0, 0);
    terrestrialLife.name = 'creation-day-6-terrestrial-life';
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? -1 : 1;
      const animal = groupAt(side * (3.5 + i % 3 * 1.65), 0, -5 - i * 2.65, terrestrialLife);
      animal.scale.setScalar(.015);
      animal.rotation.y = side * -.68;
      const color = ['#a6653f', '#765649', '#ceba94'][i % 3]!;
      addMesh(new T.SphereGeometry(.79, 16, 12), color, [0, .99, 0], [.75, .76, 1.47], animal);
      addMesh(new T.SphereGeometry(.48, 12, 9), color, [0, 1.38, -.76], [.62, 1.15, .73], animal);
      addMesh(new T.SphereGeometry(.36, 12, 9), color, [0, 1.84, -1.10], [.85, .88, 1.06], animal);
      addMesh(new T.SphereGeometry(.22, 10, 8), '#654636', [0, 1.74, -1.36], [1.04, .67, 1.17], animal);
      for (const earSide of [-1, 1]) {
        const ear = addMesh(new T.SphereGeometry(.20, 9, 6), color, [earSide * .30, 2, -1.07], [.88, .35, 1], animal);
        ear.rotation.z = earSide * .58;
      }
      for (const side of [-1, 1]) for (const back of [-1, 1]) {
        const hip = groupAt(side * .32, .81, back * .65, animal);
        addMesh(new T.CylinderGeometry(.145, .065, .72, 7), color, [0, -.32, 0], [1, 1, 1], hip);
        addMesh(new T.BoxGeometry(.15, .115, .20), '#4b3933', [0, -.70, -.024], [1, 1, 1], hip);
        animated.push({ object: hip, kind: 'leg', phase: i + (side === back ? 0 : Math.PI), baseY: 0 });
      }
      if (i % 3 === 0) for (const hornSide of [-1, 1]) {
        const horn = addMesh(new T.ConeGeometry(.077, .53, 7), '#ddc498', [hornSide * .20, 2.20, -1.08], [1, 1, 1], animal);
        horn.rotation.z = hornSide * -.39;
      }
      animated.push({ object: animal, kind: 'animal', phase: i * 1.31 + (i % 3) * .27, baseY: animal.position.y, baseRotationY: animal.rotation.y });
    }
    humanTableau = groupAt(0, 0, -15.8);
    humanTableau.name = 'creation-day-6-humanity-tableau';
    for (let i = 0; i < 2; i++) {
      const figure = groupAt(i ? 2.85 : -2.85, 0, i * .52, humanTableau);
      humanityFigures.push(figure);
      const cloth = i ? '#778e71' : '#bd8b5f';
      const skin = i ? '#87553d' : '#ae7752';
      const tunic = addMesh(new T.CylinderGeometry(.27, .48, 1.26, 14), cloth, [0, .72, 0], [1, 1, .64], figure);
      tunic.material.bumpMap = terrain.relief;
      tunic.material.bumpScale = .08;
      addMesh(new T.SphereGeometry(.25, 18, 12), skin, [0, 1.60, -.025], [.84, 1.12, .94], figure);
      addMesh(new T.SphereGeometry(.244, 14, 9), '#3d302a', [0, 1.69, .055], [.88, .78, .91], figure);
      for (const side of [-1, 1]) {
        const arm = addMesh(new T.CapsuleGeometry(.075, .47, 4, 9), skin, [side * .30, 1.06, -.016], [1, 1, 1], figure);
        arm.rotation.z = side * .22;
      }
      figure.rotation.y = i ? -.43 : .39;
      figure.scale.setScalar((i ? 1.02 : 1.16) * .015);
    }
  }
  if (day === 7) {
    const dust = new Float32Array((compact ? 36 : 74) * 3);
    for (let i = 0; i < dust.length; i += 3) {
      dust[i] = Math.sin(i * .77) * 11;
      dust[i + 1] = .42 + (i * .37) % 6;
      dust[i + 2] = 5 - (i * .61) % 40;
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(dust, 3));
    const points = new T.Points(geometry, new T.PointsMaterial({ color: '#efcc88', transparent: true, opacity: .42, size: .067, depthWrite: false }));
    scene.add(points);
    animated.push({ object: points, kind: 'plant', phase: 1, baseY: 0 });
  }

  const markerGroups = markers.map((marker) => {
    const p = markerPosition(marker.point);
    const group = groupAt(p.x, 0, p.z);
    addMesh(new T.CylinderGeometry(0.9, 1.05, 0.18, 10), '#615c58', [0, 0.1, 0], [1, 1, 1], group);
    const ring = addMesh(new T.TorusGeometry(0.67, 0.045, 7, 30), spec.accent, [0, 0.45, 0], [1, 1, 1], group, 0.38, spec.accent);
    ring.rotation.x = -Math.PI / 2;
    const crystal = addMesh(new T.OctahedronGeometry(0.42), spec.accent, [0, 1.15, 0], [1, 1.25, 1], group, 0.28, spec.accent);
    animated.push({ object: crystal, kind: 'orbit', phase: marker.point.x * 0.02, baseY: 1.15 });
    return { id: marker.id, position: p, group };
  });

  const avatar = new T.Group(); avatar.position.set(0, 0, 8); scene.add(avatar);
  const skin = { claro: '#d9a983', medio: '#b27b55', escuro: '#794e3d' }[appearance.skin];
  const cloth = { musgo: '#59694f', ocre: '#9d693c', azul: '#496f8f' }[appearance.outfit];
  const torso = new T.Group(); avatar.add(torso);
  addMesh(new T.CylinderGeometry(0.27, 0.39, 0.73, 10), cloth, [0, 0.99, 0], [1, 1, 1], torso);
  addMesh(new T.CylinderGeometry(0.34, 0.36, 0.08, 8), '#362b33', [0, 0.83, 0], [1, 1, 1], avatar);
  addMesh(new T.IcosahedronGeometry(0.23, 2), skin, [0, 1.52, -0.03], [1, 1, 1], torso);
  const hairTint = identity?.hairColor && (/^#[a-f0-9]{6}$/i.test(identity.hairColor) || Object.hasOwn(T.Color.NAMES, identity.hairColor)) ? identity.hairColor : '#342528';
  const hair = addMesh(new T.IcosahedronGeometry(0.24, 2), hairTint, [0, 1.62, 0.03], [1, 1, 1], torso);
  if (appearance.hair === 'longo') { hair.scale.set(1.05, 1.16, 1.09); addMesh(new T.CapsuleGeometry(0.13, 0.28, 4, 8), hairTint, [0, 1.42, 0.17], [1, 1, 1], torso); }
  else if (appearance.hair === 'cacheado') hair.scale.set(1.14, 1.18, 1.13);
  const cloak = addMesh(new T.CylinderGeometry(0.25, 0.4, 0.92, 10, 3, true, 0.17, 2.8), cloth, [0, 1, 0.12], [1, 1, 1], torso);
  cloak.rotation.y = -Math.PI / 2; cloak.rotation.x = 0.14; cloak.material.side = T.DoubleSide;
  const legs = [-1, 1].map((side) => { const leg = new T.Group(); leg.position.set(side * 0.16, 0.69, 0); avatar.add(leg); addMesh(new T.BoxGeometry(0.19, 0.49, 0.2), '#373441', [0, -0.22, 0], [1, 1, 1], leg); addMesh(new T.BoxGeometry(0.2, 0.15, 0.31), '#2c242a', [0, -0.6, -0.055], [1, 1, 1], leg); return leg; });
  const arms = [-1, 1].map((side) => { const arm = new T.Group(); arm.position.set(side * 0.33, 1.22, 0); torso.add(arm); addMesh(new T.CapsuleGeometry(0.104, 0.33, 4, 8), cloth, [0, -0.16, 0], [1, 1, 1], arm); addMesh(new T.IcosahedronGeometry(0.094, 1), skin, [0, -0.42, -0.015], [1, 1, 1], arm); return arm; });
  const contact = new T.Mesh(new T.PlaneGeometry(1.6, 1.3), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){ p=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 p; void main(){ gl_FragColor=vec4(.04,.034,.028,(1.-smoothstep(.05,.5,length(p)))*.59); }',
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = .024;
  avatar.add(contact);

  const dayColor = fog.color.clone();
  const firmamentColor = new T.Color('#b0d6e2');
  const nightColor = new T.Color('#464361');
  const dayThreeWetGround = new T.Color('#728891');
  const dayThreeDryGround = new T.Color('#ffffff');
  const dayThreeDryFog = new T.Color('#b8c4a2');
  const daySixSkyColor = scene.background instanceof T.Color ? scene.background.clone() : new T.Color(spec.sky);
  const daySixWarmSky = new T.Color('#e4c59a');
  const daySixWarmFog = new T.Color('#c6a27e');
  const daySixSunColor = sun.color.clone();
  const daySixWarmSun = new T.Color('#ffcf8f');
  const daySevenSkyColor = new T.Color(spec.sky);
  const daySevenSereneSky = new T.Color('#c3d2c6');
  const daySevenSereneFog = new T.Color('#d0c3a8');
  const daySevenSunColor = sun.color.clone();
  const daySevenWarmSun = new T.Color('#f8dfba');
  let played = false;
  return {
    scene, avatar, torso, cloak, legs, arms, markerGroups,
    update(time: number, cinematic: number) {
      sky.time.value = day === 5 ? time * (1 + T.MathUtils.smoothstep(cinematic || Number(played), .36, .96) * .08) : time;
      if (cinematic > 0) played = true;
      const reveal = cinematic || Number(played);
      if (day === 2) {
        const separation = T.MathUtils.smoothstep(reveal, .08, .82);
        sky.phase.value = separation;
        if (water) water.surface.position.y = T.MathUtils.lerp(.12, -.16, separation);
        fog.color.copy(dayColor).lerp(firmamentColor, separation);
        ambient.intensity = T.MathUtils.lerp(.96, 1.38, separation);
        sun.intensity = T.MathUtils.lerp(1.75, 2.6, separation);
      }
      if (water) {
        water.time.value = time;
        if (day === 3) {
          water.surface.position.y = T.MathUtils.lerp(-.05, -.30, T.MathUtils.smoothstep(reveal, .04, .72));
        }
      }
      if (day === 3 && vegetation && youngPlants) {
        const landReveal = T.MathUtils.smoothstep(reveal, .12, .88);
        vegetation.groves.scale.y = .08 + landReveal * .92;
        youngPlants.scale.y = .04 + landReveal * .96;
        terrain.ground.material.color.lerpColors(dayThreeWetGround, dayThreeDryGround, landReveal);
        fog.color.copy(dayColor).lerp(dayThreeDryFog, landReveal);
        ambient.intensity = T.MathUtils.lerp(.95, 1.38, landReveal);
        sun.intensity = T.MathUtils.lerp(1.45, 2.6, landReveal);
      }
      if (day === 4 && celestial && stars && solarLuminary && lunarLuminary) {
        const appearance = T.MathUtils.smoothstep(reveal, .03, .43);
        const night = T.MathUtils.smoothstep(reveal, .43, .96);
        sky.night.value = night;
        celestial.scale.setScalar(.08 + appearance * .92);
        celestial.rotation.z = -.04 + night * .27;
        celestial.position.y = 4.2 + night * 1.65;
        solarLuminary.material.emissiveIntensity = .2 + (1 - night) * 1.9;
        lunarLuminary.material.emissiveIntensity = .15 + night * .9;
        stars.material.opacity = .025 + night * .82;
        fog.color.copy(dayColor).lerp(nightColor, night);
        ambient.intensity = 1.2 - night * .24;
        sun.intensity = 2.6 - night * 1.35;
      }
      if (day === 5 && aquaticLife && aerialLife) {
        const aquaticReveal = T.MathUtils.smoothstep(reveal, .02, .52);
        if (water) water.surface.position.y = -.16 + Math.sin(time * .42) * (.004 + aquaticReveal * .012);
      }
      if (day === 6 && terrestrialLife && humanTableau) {
        const faunaReveal = T.MathUtils.smoothstep(reveal, .02, .68);
        const humanityReveal = T.MathUtils.smoothstep(reveal, .56, .99);
        for (const animal of terrestrialLife.children) {
          if (animal instanceof T.Group) animal.scale.setScalar(.015 + faunaReveal * .985);
        }
        humanityFigures.forEach((figure, index) => figure.scale.setScalar((index ? 1.02 : 1.16) * (.015 + humanityReveal * .985)));
        if (scene.background instanceof T.Color) scene.background.copy(daySixSkyColor).lerp(daySixWarmSky, humanityReveal * .52);
        fog.color.copy(dayColor).lerp(daySixWarmFog, humanityReveal * .48);
        ambient.intensity = T.MathUtils.lerp(1.38, 1.52, humanityReveal);
        sun.color.copy(daySixSunColor).lerp(daySixWarmSun, humanityReveal * .6);
      }
      if (day === 7) {
        const serenity = T.MathUtils.smoothstep(reveal, .04, .94);
        if (scene.background instanceof T.Color) scene.background.copy(daySevenSkyColor).lerp(daySevenSereneSky, serenity);
        fog.color.copy(dayColor).lerp(daySevenSereneFog, serenity);
        ambient.intensity = T.MathUtils.lerp(1.38, 1.5, serenity);
        sun.intensity = T.MathUtils.lerp(3.05, 2.72, serenity);
        sun.color.copy(daySevenSunColor).lerp(daySevenWarmSun, serenity * .48);
      }
      if (vegetation && day === 7) {
        const serenity = T.MathUtils.smoothstep(reveal, .04, .94);
        vegetation.crowns.rotation.z = Math.sin(time * .36) * T.MathUtils.lerp(.012, .007, serenity);
      }
      for (const item of animated) {
        if (item.revealBand) {
          const progress = item.revealBand === 'aquatic'
            ? T.MathUtils.smoothstep(reveal, .02, .52)
            : T.MathUtils.smoothstep(reveal, .40, .94);
          item.object.scale.setScalar(.015 + progress * .985);
        }
        switch (item.kind) {
          case 'bird': {
            const arc = time * (item.speed ?? .32) + item.phase;
            const movement = item.movement ?? 1;
            item.object.position.set(item.baseX! + Math.sin(arc) * 3.4 * movement, item.baseY + Math.sin(arc * 2) * .57 * movement, item.baseZ! + Math.cos(arc) * 2.8 * movement);
            item.object.rotation.set(.05, Math.atan2(-Math.cos(arc) * 3.4, Math.sin(arc) * 2.8), Math.sin(arc) * .16 * movement);
            break;
          }
          case 'fish': {
            const arc = time * (item.speed ?? .69) + item.phase;
            const movement = item.movement ?? 1;
            item.object.position.set(item.baseX! + Math.sin(arc) * .82 * movement, item.baseY + Math.sin(arc * 2) * .09 * movement, item.baseZ! + Math.cos(arc) * 1.65 * movement);
            item.object.rotation.y = Math.atan2(-Math.cos(arc) * .82, Math.sin(arc) * 1.65);
            break;
          }
          case 'wing': item.object.rotation.z = item.baseY * Math.sin(time * 5.4 * (item.speed ?? 1) + item.phase) * .54; break;
          case 'tail': item.object.rotation.y = Math.sin(time * 8.5 * (item.speed ?? 1) + item.phase) * .37; break;
          case 'leg': item.object.rotation.x = Math.sin(time * 2.2 + item.phase) * .10; break;
          case 'animal': {
            const sway = Math.sin(time * .48 + item.phase);
            item.object.position.y = item.baseY + Math.abs(sway) * .024;
            item.object.rotation.y = item.baseRotationY! + sway * .018;
            item.object.scale.setScalar(.015 + T.MathUtils.smoothstep(reveal, .02, .68) * .985);
            break;
          }
          case 'plant': item.object.rotation.z = Math.sin(time * 1.15 + item.phase) * (day === 7 ? .011 : .018); break;
          case 'orbit': item.object.rotation.y = time * .18 + item.phase; break;
        }
      }
      markerGroups.forEach(({ group }, index) => { group.rotation.y = Math.sin(time * 0.7 + index) * 0.06; });
    },
    dispose() {
      const geometries = new Set<T.BufferGeometry>();
      const materials = new Set<T.Material>();
      scene.traverse((item) => {
        if (!(item instanceof T.Mesh || item instanceof T.Points)) return;
        geometries.add(item.geometry);
        const mats = Array.isArray(item.material) ? item.material : [item.material];
        mats.forEach((mat) => materials.add(mat));
        if (item instanceof T.InstancedMesh) item.dispose();
      });
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
      terrain.relief.dispose();
      terrain.groundColor.dispose();
      sun.dispose();
    },
  };
}

export function walkCreationWorld(
  x: number,
  z: number,
  dx: number,
  dz: number,
  dt: number,
  speedMultiplier = 1,
) {
  const point = walkDayOne(x, z, dx, dz, dt, speedMultiplier);
  return { x: T.MathUtils.clamp(point.x, -3.8, 3.8), z: T.MathUtils.clamp(point.z, -16, 9) };
}
