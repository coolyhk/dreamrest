import * as THREE from 'three';
import {
  createMasterpieceTextureSet,
  type MasterpieceType,
} from '../art/textures/masterpiecePaintings';
import {
  createAquariumBackdrop,
  createBrushedBrassPbr,
  createBrushedSteelPbr,
  createKitchenSubwayTile,
  createLeatherPbr,
  createMarblePbr,
  createTablecloth,
  createWoodGrainPbr,
} from '../art/textures/pbrGenerator';
import { getFurnitureWorldCenter, getSeatWorldPositions } from '../sim/gridMath';
import type { FurnitureType, PlacedFurniture, TableclothStyle } from '../sim/types';

export class FurnitureFactory {
  private readonly clothMats: Record<TableclothStyle, THREE.MeshStandardMaterial>;
  private readonly woodMat: THREE.MeshStandardMaterial;
  private readonly mahoganyMat: THREE.MeshStandardMaterial;
  private readonly oakMat: THREE.MeshStandardMaterial;
  private readonly brassMat: THREE.MeshStandardMaterial;
  private readonly steelMat: THREE.MeshStandardMaterial;
  private readonly marbleMat: THREE.MeshStandardMaterial;
  private readonly leatherMat: THREE.MeshStandardMaterial;
  private readonly glassMat: THREE.MeshPhysicalMaterial;
  private readonly subwayMat: THREE.MeshStandardMaterial;
  private readonly lampShadeGreen: THREE.MeshStandardMaterial;
  private readonly lampShadeAmber: THREE.MeshStandardMaterial;
  private readonly lampBulbMat: THREE.MeshStandardMaterial;
  private readonly stoveFlameMat: THREE.MeshStandardMaterial;
  private readonly plantMat: THREE.MeshStandardMaterial;
  private readonly potMat: THREE.MeshStandardMaterial;
  private readonly dirtyBadgeMat: THREE.MeshBasicMaterial;
  private readonly aquariumMat: THREE.MeshStandardMaterial;
  private readonly masterpieceMats = new Map<MasterpieceType, { mat: THREE.MeshStandardMaterial; aspect: number }>();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private currentCloth: TableclothStyle = 'peach';

  constructor() {
    const peach = createTablecloth('peach');
    const ivory = createTablecloth('ivory');
    const burgundy = createTablecloth('burgundy');
    const subway = createKitchenSubwayTile();
    const walnut = createWoodGrainPbr('walnut');
    const mahogany = createWoodGrainPbr('mahogany');
    const oak = createWoodGrainPbr('oak');
    const brass = createBrushedBrassPbr();
    const steel = createBrushedSteelPbr();
    const marble = createMarblePbr('carrara');
    const leather = createLeatherPbr('burgundy');
    const aqua = createAquariumBackdrop();

    for (const t of [peach, ivory, burgundy, subway, walnut, mahogany, oak, brass, steel, marble, leather]) {
      this.disposables.push(t.map, t.roughnessMap, t.bumpMap);
    }
    this.disposables.push(aqua.map, aqua.emissiveMap);

    this.clothMats = {
      peach: this.reg(new THREE.MeshStandardMaterial({ ...peach, bumpScale: 0.032, roughness: 0.86 })),
      ivory: this.reg(new THREE.MeshStandardMaterial({ ...ivory, bumpScale: 0.032, roughness: 0.86 })),
      burgundy: this.reg(new THREE.MeshStandardMaterial({ ...burgundy, bumpScale: 0.032, roughness: 0.84 })),
    };
    this.woodMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...walnut,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.05,
        envMapIntensity: 0.75,
      })
    );
    this.mahoganyMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...mahogany,
        bumpScale: 0.022,
        roughness: 0.42,
        metalness: 0.1,
        envMapIntensity: 1.0,
      })
    );
    this.oakMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...oak,
        bumpScale: 0.026,
        roughness: 0.62,
        metalness: 0.04,
        envMapIntensity: 0.75,
      })
    );
    this.brassMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...brass,
        bumpScale: 0.014,
        roughness: 0.28,
        metalness: 0.88,
        envMapIntensity: 1.35,
      })
    );
    this.steelMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...steel,
        bumpScale: 0.015,
        roughness: 0.26,
        metalness: 0.86,
        envMapIntensity: 1.25,
      })
    );
    this.marbleMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...marble,
        bumpScale: 0.012,
        roughness: 0.22,
        metalness: 0.06,
        envMapIntensity: 1.15,
      })
    );
    this.leatherMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...leather,
        bumpScale: 0.035,
        roughness: 0.56,
        metalness: 0.06,
        envMapIntensity: 0.85,
      })
    );
    this.glassMat = this.reg(
      new THREE.MeshPhysicalMaterial({
        color: '#D8F3FF',
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.38,
        reflectivity: 0.9,
        envMapIntensity: 1.4,
      })
    );
    this.subwayMat = this.reg(
      new THREE.MeshStandardMaterial({ ...subway, roughness: 0.32, bumpScale: 0.022, envMapIntensity: 1.0 })
    );
    this.lampShadeGreen = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#2A8A5C',
        emissive: '#38B574',
        emissiveIntensity: 0.85,
        roughness: 0.26,
        envMapIntensity: 1.1,
      })
    );
    this.lampShadeAmber = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#F5C469',
        emissive: '#FFA940',
        emissiveIntensity: 1.5,
        roughness: 0.24,
        envMapIntensity: 1.1,
      })
    );
    this.lampBulbMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FFF3CC',
        emissive: '#FFB952',
        emissiveIntensity: 2.2,
      })
    );
    this.stoveFlameMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FF9E3D',
        emissive: '#FF5E1A',
        emissiveIntensity: 2.4,
      })
    );
    this.plantMat = this.reg(new THREE.MeshStandardMaterial({ color: '#2F7A48', roughness: 0.82 }));
    this.potMat = this.reg(new THREE.MeshStandardMaterial({ color: '#9E563B', roughness: 0.72, envMapIntensity: 0.6 }));
    this.dirtyBadgeMat = this.reg(new THREE.MeshBasicMaterial({ color: '#8F6A48' }));
    this.aquariumMat = this.reg(
      new THREE.MeshStandardMaterial({
        map: aqua.map,
        emissiveMap: aqua.emissiveMap,
        emissive: '#6CE5F7',
        emissiveIntensity: 0.88,
        roughness: 0.14,
        metalness: 0.1,
      })
    );

    const artTypes: MasterpieceType[] = [
      'painting_easel',
      'painting_starry_night',
      'painting_mona_lisa',
      'painting_pearl_earring',
      'painting_water_lilies',
      'painting_great_wave',
      'painting_sunflowers',
    ];
    for (const at of artTypes) {
      const set = createMasterpieceTextureSet(at);
      this.disposables.push(set.map, set.bumpMap, set.roughnessMap);
      const mat = this.reg(
        new THREE.MeshStandardMaterial({
          map: set.map,
          bumpMap: set.bumpMap,
          bumpScale: 0.028,
          roughnessMap: set.roughnessMap,
          roughness: 0.58,
          metalness: 0.04,
          envMapIntensity: 0.8,
        })
      );
      this.masterpieceMats.set(at, { mat, aspect: set.aspect });
    }
  }

  setTableclothStyle(style: TableclothStyle): void {
    this.currentCloth = style;
  }

  updateGlow(lampFactor: number, elapsedSec: number): void {
    const f = 1 + Math.sin(elapsedSec * 6.0) * 0.14;
    this.lampBulbMat.emissiveIntensity = 0.85 + lampFactor * 1.4;
    this.lampShadeGreen.emissiveIntensity = 0.45 + lampFactor * 0.9;
    this.lampShadeAmber.emissiveIntensity = 0.65 + lampFactor * 1.25;
    this.stoveFlameMat.emissiveIntensity = 1.65 + 0.95 * f;
    this.aquariumMat.emissiveIntensity = 0.78 + Math.sin(elapsedSec * 2.4) * 0.14 + lampFactor * 0.25;
  }

  buildMesh(item: PlacedFurniture): THREE.Group {
    const g = new THREE.Group();
    const c = getFurnitureWorldCenter(item);
    g.position.set(c.x, 0, c.z);
    g.userData = { furnitureId: item.id, type: item.type };

    const rotY = item.rotation * (Math.PI / 2);
    const inner = new THREE.Group();
    inner.rotation.y = rotY;
    g.add(inner);

    const w = item.width;
    const d = item.depth;

    switch (item.type) {
      case 'table_2':
      case 'table_4':
      case 'table_6':
      case 'table_luxury': {
        const tw = w - 0.14;
        const td = d - 0.18;
        const clothMat = item.type === 'table_luxury' ? this.clothMats.burgundy : this.clothMats[this.currentCloth];
        // Pedestal legs
        const legCount = item.type === 'table_6' ? 2 : 1;
        for (let i = 0; i < legCount; i++) {
          const lx = legCount === 2 ? (i === 0 ? -0.75 : 0.75) : 0;
          const leg = new THREE.Mesh(this.box(0.14, 0.56, 0.14), this.woodMat);
          leg.position.set(lx, 0.28, 0);
          leg.castShadow = true;
          inner.add(leg);
        }
        // Draped tabletop cloth
        const top = new THREE.Mesh(this.box(tw, 0.28, td), clothMat);
        top.position.y = 0.6;
        top.castShadow = true;
        top.receiveShadow = true;
        inner.add(top);

        // Warm banker table lamp (green or amber homage to Bistro 2!)
        const lampBase = new THREE.Mesh(this.cyl(0.05, 0.08, 0.16), this.brassMat);
        lampBase.position.set(0, 0.82, 0);
        inner.add(lampBase);
        const shade = new THREE.Mesh(
          this.cyl(0.08, 0.16, 0.14),
          item.type === 'table_luxury' || item.type === 'table_2' ? this.lampShadeAmber : this.lampShadeGreen
        );
        shade.position.set(0, 0.94, 0);
        inner.add(shade);

        // Chairs positioned directly in world-aligned seat coordinates (not rotated inner)
        const seats = getSeatWorldPositions(item);
        for (const s of seats) {
          const ch = this.buildChair();
          ch.position.set(s.x - c.x, 0, s.z - c.z);
          ch.rotation.y = Math.atan2(s.faceX, s.faceZ);
          g.add(ch);
        }

        // Dirty table plate stack indicator
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06), this.dirtyBadgeMat);
          dirty.position.set(0.28, 0.77, 0.12);
          g.add(dirty);
        }
        break;
      }

      case 'table_marble_2': {
        // Carrara marble bistro table with sculpted brass pedestal
        const base = new THREE.Mesh(this.cyl(0.14, 0.24, 0.08), this.brassMat);
        base.position.y = 0.04;
        inner.add(base);
        const pole = new THREE.Mesh(this.cyl(0.06, 0.07, 0.64), this.brassMat);
        pole.position.y = 0.36;
        pole.castShadow = true;
        inner.add(pole);
        const rim = new THREE.Mesh(this.cyl(0.46, 0.46, 0.05), this.brassMat);
        rim.position.y = 0.68;
        inner.add(rim);
        const marbleTop = new THREE.Mesh(this.cyl(0.43, 0.43, 0.06), this.marbleMat);
        marbleTop.position.y = 0.72;
        marbleTop.castShadow = true;
        marbleTop.receiveShadow = true;
        inner.add(marbleTop);
        const candle = new THREE.Mesh(this.cyl(0.04, 0.05, 0.14), this.lampBulbMat);
        candle.position.y = 0.82;
        inner.add(candle);
        for (const s of getSeatWorldPositions(item)) {
          const ch = this.buildChair();
          ch.position.set(s.x - c.x, 0, s.z - c.z);
          ch.rotation.y = Math.atan2(s.faceX, s.faceZ);
          g.add(ch);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06), this.dirtyBadgeMat);
          dirty.position.set(0.22, 0.78, 0.1);
          g.add(dirty);
        }
        break;
      }

      case 'table_booth_4': {
        // Parisian tufted burgundy velvet booth table
        const leg = new THREE.Mesh(this.box(0.24, 0.56, 0.24), this.brassMat);
        leg.position.y = 0.28;
        inner.add(leg);
        const slab = new THREE.Mesh(this.box(w - 0.16, 0.1, d - 0.16), this.mahoganyMat);
        slab.position.y = 0.62;
        slab.castShadow = true;
        slab.receiveShadow = true;
        inner.add(slab);
        const brassEdge = new THREE.Mesh(this.box(w - 0.12, 0.04, d - 0.12), this.brassMat);
        brassEdge.position.y = 0.6;
        inner.add(brassEdge);
        const shade = new THREE.Mesh(this.cyl(0.09, 0.17, 0.15), this.lampShadeAmber);
        shade.position.y = 0.82;
        inner.add(shade);
        // Plush tufted booth benches on front & back
        for (const bz of [-0.46, 0.46]) {
          const benchSeat = new THREE.Mesh(this.box(w - 0.14, 0.22, 0.34), this.leatherMat);
          benchSeat.position.set(0, 0.34, bz);
          benchSeat.castShadow = true;
          inner.add(benchSeat);
          const benchBack = new THREE.Mesh(this.box(w - 0.14, 0.58, 0.12), this.leatherMat);
          benchBack.position.set(0, 0.62, bz + (bz > 0 ? 0.16 : -0.16));
          benchBack.castShadow = true;
          inner.add(benchBack);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06), this.dirtyBadgeMat);
          dirty.position.set(0.32, 0.72, 0.1);
          g.add(dirty);
        }
        break;
      }

      case 'table_tatami_4': {
        // Authentic Kyoto woven tatami platform + lacquer low chabudai + zabuton cushions + tea set!
        const platform = new THREE.Mesh(
          this.box(w - 0.06, 0.14, d - 0.06),
          this.reg(new THREE.MeshStandardMaterial({ color: '#BFB37C', roughness: 0.86 }))
        );
        platform.position.y = 0.07;
        platform.receiveShadow = true;
        inner.add(platform);
        const border = new THREE.Mesh(this.box(w - 0.02, 0.12, d - 0.02), this.woodMat);
        border.position.y = 0.06;
        inner.add(border);
        // Low dark lacquer chabudai table
        const lowTable = new THREE.Mesh(this.box(1.12, 0.08, 0.88), this.mahoganyMat);
        lowTable.position.y = 0.44;
        lowTable.castShadow = true;
        lowTable.receiveShadow = true;
        inner.add(lowTable);
        for (const lx of [-0.46, 0.46]) {
          for (const lz of [-0.34, 0.34]) {
            const tl = new THREE.Mesh(this.box(0.08, 0.28, 0.08), this.mahoganyMat);
            tl.position.set(lx, 0.28, lz);
            inner.add(tl);
          }
        }
        // Ceramic Japanese teapot & lantern centerpiece
        const teapot = new THREE.Mesh(this.cyl(0.08, 0.1, 0.12), this.steelMat);
        teapot.position.set(0, 0.54, 0);
        inner.add(teapot);
        // 4 Crimson brocade zabuton floor cushions
        for (const [cx, cz] of [
          [-0.36, -0.64],
          [0.36, -0.64],
          [-0.36, 0.64],
          [0.36, 0.64],
        ]) {
          const zab = new THREE.Mesh(this.box(0.42, 0.09, 0.42), this.clothMats.burgundy);
          zab.position.set(cx, 0.18, cz);
          zab.castShadow = true;
          inner.add(zab);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06), this.dirtyBadgeMat);
          dirty.position.set(0.28, 0.54, 0.12);
          g.add(dirty);
        }
        break;
      }

      case 'table_teppan_4': {
        // Sizzling Japanese Teppanyaki live grill counter + 4 stools!
        const counter = new THREE.Mesh(this.box(w - 0.08, 0.84, d - 0.12), this.mahoganyMat);
        counter.position.y = 0.42;
        counter.castShadow = true;
        counter.receiveShadow = true;
        inner.add(counter);
        const rim = new THREE.Mesh(this.box(w - 0.02, 0.08, d - 0.06), this.oakMat);
        rim.position.y = 0.86;
        inner.add(rim);
        // Brushed steel hot teppan griddle plate + flame glow!
        const griddle = new THREE.Mesh(this.box(w - 0.34, 0.05, d - 0.32), this.steelMat);
        griddle.position.y = 0.91;
        inner.add(griddle);
        const flameStrip = new THREE.Mesh(this.box(w - 0.72, 0.04, 0.14), this.stoveFlameMat);
        flameStrip.position.y = 0.94;
        inner.add(flameStrip);
        for (const s of getSeatWorldPositions(item)) {
          const stool = new THREE.Group();
          const sLeg = new THREE.Mesh(this.cyl(0.04, 0.06, 0.48), this.brassMat);
          sLeg.position.y = 0.24;
          stool.add(sLeg);
          const sTop = new THREE.Mesh(this.cyl(0.18, 0.18, 0.07), this.leatherMat);
          sTop.position.y = 0.5;
          stool.add(sTop);
          stool.position.set(s.x - c.x, 0, s.z - c.z);
          g.add(stool);
        }
        break;
      }

      case 'table_royal_6': {
        // Grand gilded Versailles 6-seat banquet table with twin brass candelabra!
        for (const lx of [-0.92, 0, 0.92]) {
          const ped = new THREE.Mesh(this.cyl(0.11, 0.16, 0.58), this.brassMat);
          ped.position.set(lx, 0.29, 0);
          ped.castShadow = true;
          inner.add(ped);
        }
        const cloth = new THREE.Mesh(this.box(w - 0.12, 0.3, d - 0.14), this.clothMats.burgundy);
        cloth.position.y = 0.62;
        cloth.castShadow = true;
        cloth.receiveShadow = true;
        inner.add(cloth);
        const runner = new THREE.Mesh(this.box(w - 0.26, 0.03, 0.34), this.brassMat);
        runner.position.y = 0.78;
        inner.add(runner);
        for (const cx of [-0.65, 0.65]) {
          const stem = new THREE.Mesh(this.cyl(0.03, 0.07, 0.24), this.brassMat);
          stem.position.set(cx, 0.91, 0);
          inner.add(stem);
          const glow = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.07, 8, 8)), this.lampBulbMat);
          glow.position.set(cx, 1.06, 0);
          inner.add(glow);
        }
        for (const s of getSeatWorldPositions(item)) {
          const ch = this.buildChair();
          ch.position.set(s.x - c.x, 0, s.z - c.z);
          ch.rotation.y = Math.atan2(s.faceX, s.faceZ);
          g.add(ch);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06), this.dirtyBadgeMat);
          dirty.position.set(0.32, 0.82, 0.12);
          g.add(dirty);
        }
        break;
      }

      case 'register': {
        const counter = new THREE.Mesh(this.box(w - 0.1, 0.92, d - 0.18), this.mahoganyMat);
        counter.position.y = 0.46;
        counter.castShadow = true;
        counter.receiveShadow = true;
        inner.add(counter);
        const topSlab = new THREE.Mesh(this.box(w - 0.02, 0.08, d - 0.1), this.brassMat);
        topSlab.position.y = 0.94;
        inner.add(topSlab);
        // Vintage register box + glowing green LCD display
        const regBox = new THREE.Mesh(this.box(0.55, 0.36, 0.45), this.steelMat);
        regBox.position.set(-0.35, 1.16, 0);
        regBox.castShadow = true;
        inner.add(regBox);
        const screen = new THREE.Mesh(
          this.box(0.32, 0.12, 0.05),
          this.reg(new THREE.MeshStandardMaterial({ color: '#8CFFA8', emissive: '#38D970', emissiveIntensity: 1.8 }))
        );
        screen.position.set(-0.35, 1.38, 0.16);
        inner.add(screen);
        // Menu ledger book
        const book = new THREE.Mesh(this.box(0.38, 0.06, 0.28), this.clothMats.burgundy);
        book.position.set(0.45, 1.01, 0);
        inner.add(book);
        break;
      }

      case 'kitchen_stove': {
        const body = new THREE.Mesh(this.box(w - 0.06, 0.88, d - 0.08), this.steelMat);
        body.position.y = 0.44;
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        // Glowing gas burners
        for (const bx of [-0.45, 0.45]) {
          const grate = new THREE.Mesh(this.cyl(0.24, 0.26, 0.05), this.mahoganyMat);
          grate.position.set(bx, 0.91, 0);
          inner.add(grate);
          const flame = new THREE.Mesh(this.cyl(0.14, 0.16, 0.06), this.stoveFlameMat);
          flame.position.set(bx, 0.94, 0);
          inner.add(flame);
        }
        // Copper pot
        const pot = new THREE.Mesh(
          this.cyl(0.16, 0.15, 0.22),
          this.reg(new THREE.MeshStandardMaterial({ color: '#C97B4B', roughness: 0.3, metalness: 0.72 }))
        );
        pot.position.set(-0.45, 1.06, 0);
        inner.add(pot);
        // Exhaust hood floating cleanly above stove
        const hood = new THREE.Mesh(this.box(w, 0.32, d + 0.1), this.steelMat);
        hood.position.set(0, 2.38, 0);
        hood.castShadow = true;
        inner.add(hood);
        break;
      }

      case 'kitchen_oven': {
        // Commercial rotary deck oven (front glass door faces +Z)
        const body = new THREE.Mesh(this.box(w - 0.08, 1.32, d - 0.1), this.steelMat);
        body.position.y = 0.66;
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        // Dark oven door bezel & glowing amber oven window on +Z face
        const bezel = new THREE.Mesh(this.box(w - 0.34, 0.56, 0.06), this.mahoganyMat);
        bezel.position.set(0, 0.68, d / 2 - 0.04);
        inner.add(bezel);
        const ovenWindow = new THREE.Mesh(this.box(w - 0.48, 0.38, 0.04), this.stoveFlameMat);
        ovenWindow.position.set(0, 0.68, d / 2 - 0.01);
        inner.add(ovenWindow);
        // Chrome oven handle bar & brass temp dials
        const handle = new THREE.Mesh(this.box(w - 0.46, 0.05, 0.08), this.brassMat);
        handle.position.set(0, 1.0, d / 2 + 0.02);
        inner.add(handle);
        for (const dx of [-0.55, -0.35, 0.35, 0.55]) {
          const dial = new THREE.Mesh(this.cyl(0.05, 0.05, 0.05), this.brassMat);
          dial.rotation.x = Math.PI / 2;
          dial.position.set(dx, 1.18, d / 2 - 0.03);
          inner.add(dial);
        }
        // Top vent chimney
        const vent = new THREE.Mesh(this.cyl(0.12, 0.14, 0.52), this.steelMat);
        vent.position.set(0.45, 1.56, -0.15);
        inner.add(vent);
        break;
      }

      case 'kitchen_fridge': {
        // Tall commercial double-door stainless refrigerator (doors face +Z)
        const body = new THREE.Mesh(this.box(w - 0.08, 1.92, d - 0.1), this.steelMat);
        body.position.y = 0.96;
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        // Center door seam + twin vertical chrome handles on +Z face
        const seam = new THREE.Mesh(this.box(0.03, 1.58, 0.04), this.mahoganyMat);
        seam.position.set(0, 0.96, d / 2 - 0.03);
        inner.add(seam);
        for (const hx of [-0.1, 0.1]) {
          const hbar = new THREE.Mesh(this.box(0.04, 0.55, 0.08), this.brassMat);
          hbar.position.set(hx, 1.06, d / 2 + 0.01);
          inner.add(hbar);
        }
        // Cool green digital temp display at top (+Z)
        const tempLed = new THREE.Mesh(
          this.box(0.26, 0.09, 0.04),
          this.reg(new THREE.MeshStandardMaterial({ color: '#9EF5FF', emissive: '#34C8E8', emissiveIntensity: 1.7 }))
        );
        tempLed.position.set(0, 1.8, d / 2 - 0.02);
        inner.add(tempLed);
        // Bottom cooling grille
        const grille = new THREE.Mesh(this.box(w - 0.2, 0.2, 0.04), this.mahoganyMat);
        grille.position.set(0, 0.15, d / 2 - 0.03);
        inner.add(grille);
        break;
      }

      case 'kitchen_sink': {
        // Commercial twin-basin stainless sink (operator stands on +Z side, backsplash on -Z)
        const legs = [
          [-w / 2 + 0.12, -d / 2 + 0.12],
          [w / 2 - 0.12, -d / 2 + 0.12],
          [-w / 2 + 0.12, d / 2 - 0.12],
          [w / 2 - 0.12, d / 2 - 0.12],
        ];
        for (const [lx, lz] of legs) {
          const leg = new THREE.Mesh(this.cyl(0.04, 0.04, 0.62), this.steelMat);
          leg.position.set(lx, 0.31, lz);
          inner.add(leg);
        }
        const basinBlock = new THREE.Mesh(this.box(w - 0.08, 0.34, d - 0.1), this.steelMat);
        basinBlock.position.y = 0.74;
        basinBlock.castShadow = true;
        basinBlock.receiveShadow = true;
        inner.add(basinBlock);
        // Twin dark-blue water basins
        const waterMat = this.reg(new THREE.MeshStandardMaterial({ color: '#64B8E0', roughness: 0.18, metalness: 0.25 }));
        for (const bx of [-0.42, 0.42]) {
          const basin = new THREE.Mesh(this.box(0.68, 0.05, 0.56), waterMat);
          basin.position.set(bx, 0.9, 0.04);
          inner.add(basin);
        }
        // Backsplash on -Z rear edge + arched chrome faucet pointing toward +Z
        const splash = new THREE.Mesh(this.box(w - 0.08, 0.32, 0.08), this.steelMat);
        splash.position.set(0, 1.06, -d / 2 + 0.08);
        inner.add(splash);
        const faucetStem = new THREE.Mesh(this.cyl(0.03, 0.035, 0.36), this.brassMat);
        faucetStem.position.set(0, 1.12, -d / 2 + 0.16);
        inner.add(faucetStem);
        const spout = new THREE.Mesh(this.box(0.05, 0.05, 0.26), this.brassMat);
        spout.position.set(0, 1.28, -d / 2 + 0.28);
        inner.add(spout);
        break;
      }

      case 'kitchen_prep_table': {
        // Commercial stainless prep table with butcher board & hotel pans (+Z front)
        const shelf = new THREE.Mesh(this.box(w - 0.14, 0.06, d - 0.18), this.steelMat);
        shelf.position.y = 0.24;
        inner.add(shelf);
        for (const [lx, lz] of [
          [-w / 2 + 0.12, -d / 2 + 0.12],
          [w / 2 - 0.12, -d / 2 + 0.12],
          [-w / 2 + 0.12, d / 2 - 0.12],
          [w / 2 - 0.12, d / 2 - 0.12],
        ]) {
          const leg = new THREE.Mesh(this.cyl(0.045, 0.045, 0.84), this.steelMat);
          leg.position.set(lx, 0.42, lz);
          inner.add(leg);
        }
        const top = new THREE.Mesh(this.box(w - 0.06, 0.1, d - 0.08), this.steelMat);
        top.position.y = 0.86;
        top.castShadow = true;
        top.receiveShadow = true;
        inner.add(top);
        // Wooden cutting board near front (+Z)
        const board = new THREE.Mesh(this.box(0.76, 0.05, 0.46), this.woodMat);
        board.position.set(-0.36, 0.93, 0.1);
        inner.add(board);
        // Ingredient hotel pans along rear (-Z)
        const greenMat = this.plantMat;
        const redMat = this.clothMats.burgundy;
        const pan1 = new THREE.Mesh(this.box(0.32, 0.08, 0.28), greenMat);
        pan1.position.set(0.28, 0.94, -0.18);
        const pan2 = new THREE.Mesh(this.box(0.32, 0.08, 0.28), redMat);
        pan2.position.set(0.66, 0.94, -0.18);
        inner.add(pan1, pan2);
        break;
      }

      case 'kitchen_dishwasher': {
        // High-temp commercial pass-through dishwasher (front handle & blue LED face +Z)
        const base = new THREE.Mesh(this.box(w - 0.08, 1.38, d - 0.1), this.steelMat);
        base.position.y = 0.69;
        base.castShadow = true;
        base.receiveShadow = true;
        inner.add(base);
        const hoodBand = new THREE.Mesh(this.box(w - 0.04, 0.44, d - 0.06), this.subwayMat);
        hoodBand.position.y = 1.12;
        inner.add(hoodBand);
        const handle = new THREE.Mesh(this.box(w - 0.24, 0.05, 0.08), this.brassMat);
        handle.position.set(0, 0.94, d / 2 + 0.02);
        inner.add(handle);
        const led = new THREE.Mesh(
          this.box(0.18, 0.07, 0.04),
          this.reg(new THREE.MeshStandardMaterial({ color: '#7AE3FF', emissive: '#22A8F5', emissiveIntensity: 2.0 }))
        );
        led.position.set(0.22, 1.24, d / 2 - 0.01);
        inner.add(led);
        break;
      }

      case 'wine_bar': {
        // French Wine & Espresso Bar Counter (customer bar front faces +Z)
        const base = new THREE.Mesh(this.box(w - 0.08, 0.98, d - 0.14), this.mahoganyMat);
        base.position.y = 0.49;
        base.castShadow = true;
        base.receiveShadow = true;
        inner.add(base);
        // Brass footrest rail on front (+Z)
        const footRail = new THREE.Mesh(this.cyl(0.03, 0.03, w - 0.16), this.brassMat);
        footRail.rotation.z = Math.PI / 2;
        footRail.position.set(0, 0.18, d / 2 - 0.01);
        inner.add(footRail);
        const marbleTop = new THREE.Mesh(this.box(w + 0.04, 0.08, d - 0.04), this.clothMats.ivory);
        marbleTop.position.y = 1.02;
        marbleTop.castShadow = true;
        inner.add(marbleTop);
        // Espresso machine + glowing amber bottle display
        const espresso = new THREE.Mesh(this.box(0.46, 0.36, 0.36), this.steelMat);
        espresso.position.set(-0.48, 1.24, -0.05);
        inner.add(espresso);
        for (const bx of [0.15, 0.35, 0.55]) {
          const bottle = new THREE.Mesh(this.cyl(0.045, 0.055, 0.32), bx === 0.35 ? this.lampShadeAmber : this.plantMat);
          bottle.position.set(bx, 1.22, -0.1);
          inner.add(bottle);
        }
        break;
      }

      case 'kitchen_pass': {
        const base = new THREE.Mesh(this.box(w - 0.1, 0.88, d - 0.06), this.subwayMat);
        base.position.y = 0.44;
        base.castShadow = true;
        base.receiveShadow = true;
        inner.add(base);
        const shelf = new THREE.Mesh(this.box(w + 0.05, 0.08, d), this.woodMat);
        shelf.position.y = 0.92;
        shelf.castShadow = true;
        inner.add(shelf);
        // Service bell!
        const bell = new THREE.Mesh(this.cyl(0.06, 0.11, 0.08), this.brassMat);
        bell.position.set(0, 1.0, 0.55);
        inner.add(bell);
        break;
      }

      case 'restroom': {
        const booth = new THREE.Mesh(this.box(w - 0.1, 2.15, d - 0.1), this.subwayMat);
        booth.position.y = 1.075;
        booth.castShadow = true;
        booth.receiveShadow = true;
        inner.add(booth);
        // Door faces +Z consistently with the directional arrow
        const door = new THREE.Mesh(this.box(0.8, 1.65, 0.12), this.woodMat);
        door.position.set(0, 0.825, d / 2 - 0.03);
        inner.add(door);
        const trim = new THREE.Mesh(this.box(w - 0.06, 0.12, d - 0.06), this.mahoganyMat);
        trim.position.y = 2.18;
        inner.add(trim);
        break;
      }

      case 'plant_boxwood': {
        const pot = new THREE.Mesh(this.cyl(0.24, 0.18, 0.42), this.potMat);
        pot.position.y = 0.21;
        pot.castShadow = true;
        inner.add(pot);
        const bush = new THREE.Mesh(this.reg(new THREE.DodecahedronGeometry(0.36, 0)), this.plantMat);
        bush.position.y = 0.68;
        bush.castShadow = true;
        inner.add(bush);
        break;
      }

      case 'lamp_floor': {
        const base = new THREE.Mesh(this.cyl(0.14, 0.2, 0.08), this.brassMat);
        base.position.y = 0.04;
        inner.add(base);
        const pole = new THREE.Mesh(this.cyl(0.035, 0.04, 1.72), this.brassMat);
        pole.position.y = 0.9;
        pole.castShadow = true;
        inner.add(pole);
        const shade = new THREE.Mesh(this.cyl(0.18, 0.28, 0.34), this.lampShadeAmber);
        shade.position.y = 1.85;
        inner.add(shade);
        break;
      }

      case 'painting_easel':
      case 'painting_starry_night':
      case 'painting_mona_lisa':
      case 'painting_pearl_earring':
      case 'painting_water_lilies':
      case 'painting_great_wave':
      case 'painting_sunflowers': {
        const art = this.masterpieceMats.get(item.type as MasterpieceType);
        const isWide = w >= 2;
        const canvasW = isWide ? 1.56 : 0.76;
        const canvasH = isWide ? 0.96 : 0.94;
        const tilt = -0.09;

        // Stepped museum walnut pedestal base
        const plinthLow = new THREE.Mesh(this.box(isWide ? 1.78 : 0.84, 0.12, 0.48), this.mahoganyMat);
        plinthLow.position.set(0, 0.06, -0.05);
        plinthLow.castShadow = true;
        plinthLow.receiveShadow = true;
        inner.add(plinthLow);
        const plinth = new THREE.Mesh(this.box(isWide ? 1.66 : 0.74, 0.14, 0.4), this.woodMat);
        plinth.position.set(0, 0.18, -0.05);
        plinth.castShadow = true;
        inner.add(plinth);
        const plinthTrim = new THREE.Mesh(this.box(isWide ? 1.7 : 0.78, 0.035, 0.43), this.brassMat);
        plinthTrim.position.set(0, 0.25, -0.05);
        inner.add(plinthTrim);

        // Sleek twin gallery easel uprights + rear A-frame support leg
        const postXs = isWide ? [-0.6, 0.6] : [-0.25, 0.25];
        for (const px of postXs) {
          const post = new THREE.Mesh(this.box(0.065, 1.38, 0.065), this.mahoganyMat);
          post.position.set(px, 0.92, -0.07);
          post.castShadow = true;
          inner.add(post);
          const rearLeg = new THREE.Mesh(this.box(0.05, 1.15, 0.05), this.woodMat);
          rearLeg.position.set(px, 0.72, -0.22);
          rearLeg.rotation.x = 0.26;
          inner.add(rearLeg);
        }

        // Group for tilted baroque frame + recessed museum canvas
        const frameGroup = new THREE.Group();
        frameGroup.position.set(0, 1.2, 0.02);
        frameGroup.rotation.x = tilt;

        // Dark backing board
        const backing = new THREE.Mesh(this.box(canvasW + 0.16, canvasH + 0.16, 0.04), this.mahoganyMat);
        backing.position.z = -0.025;
        backing.castShadow = true;
        frameGroup.add(backing);

        // 4-piece stepped gilded Baroque outer moulding rails (recesses canvas realistically!)
        const mThick = 0.085;
        const mDepth = 0.075;
        const topRail = new THREE.Mesh(this.box(canvasW + mThick * 2, mThick, mDepth), this.brassMat);
        topRail.position.set(0, canvasH / 2 + mThick / 2, 0.015);
        const botRail = new THREE.Mesh(this.box(canvasW + mThick * 2, mThick, mDepth), this.brassMat);
        botRail.position.set(0, -(canvasH / 2 + mThick / 2), 0.015);
        const leftRail = new THREE.Mesh(this.box(mThick, canvasH, mDepth), this.brassMat);
        leftRail.position.set(-(canvasW / 2 + mThick / 2), 0, 0.015);
        const rightRail = new THREE.Mesh(this.box(mThick, canvasH, mDepth), this.brassMat);
        rightRail.position.set(canvasW / 2 + mThick / 2, 0, 0.015);
        frameGroup.add(topRail, botRail, leftRail, rightRail);

        // Inner linen matte slip border
        const slipW = 0.028;
        const slipTop = new THREE.Mesh(this.box(canvasW + slipW * 2, slipW, 0.03), this.marbleMat);
        slipTop.position.set(0, canvasH / 2 + slipW / 2, 0.012);
        const slipBot = new THREE.Mesh(this.box(canvasW + slipW * 2, slipW, 0.03), this.marbleMat);
        slipBot.position.set(0, -(canvasH / 2 + slipW / 2), 0.012);
        const slipL = new THREE.Mesh(this.box(slipW, canvasH, 0.03), this.marbleMat);
        slipL.position.set(-(canvasW / 2 + slipW / 2), 0, 0.012);
        const slipR = new THREE.Mesh(this.box(slipW, canvasH, 0.03), this.marbleMat);
        slipR.position.set(canvasW / 2 + slipW / 2, 0, 0.012);
        frameGroup.add(slipTop, slipBot, slipL, slipR);

        // 4 corner gilded baroque rosettes
        for (const [cx, cy] of [
          [-canvasW / 2 - mThick / 2, canvasH / 2 + mThick / 2],
          [canvasW / 2 + mThick / 2, canvasH / 2 + mThick / 2],
          [-canvasW / 2 - mThick / 2, -canvasH / 2 - mThick / 2],
          [canvasW / 2 + mThick / 2, -canvasH / 2 - mThick / 2],
        ]) {
          const ros = new THREE.Mesh(this.box(mThick + 0.025, mThick + 0.025, mDepth + 0.015), this.brassMat);
          ros.position.set(cx, cy, 0.02);
          frameGroup.add(ros);
        }

        // High-res museum oil canvas facing +Z cleanly recessed inside frame!
        const artMesh = new THREE.Mesh(
          this.reg(new THREE.PlaneGeometry(canvasW, canvasH)),
          art ? art.mat : this.clothMats.ivory
        );
        artMesh.position.set(0, 0, 0.008);
        frameGroup.add(artMesh);

        // Museum arched brass picture light over the top moulding
        const lampStem = new THREE.Mesh(this.box(0.04, 0.04, 0.22), this.brassMat);
        lampStem.position.set(0, canvasH / 2 + mThick + 0.03, 0.09);
        const lampHood = new THREE.Mesh(this.cyl(0.03, 0.038, isWide ? 0.56 : 0.34), this.brassMat);
        lampHood.rotation.z = Math.PI / 2;
        lampHood.position.set(0, canvasH / 2 + mThick + 0.02, 0.2);
        const lampGlow = new THREE.Mesh(this.box(isWide ? 0.48 : 0.28, 0.022, 0.035), this.lampBulbMat);
        lampGlow.position.set(0, canvasH / 2 + mThick - 0.005, 0.2);
        frameGroup.add(lampStem, lampHood, lampGlow);
        inner.add(frameGroup);

        // Brass gallery nameplate on plinth front
        const plaque = new THREE.Mesh(this.box(0.32, 0.075, 0.025), this.brassMat);
        plaque.position.set(0, 0.17, 0.16);
        inner.add(plaque);
        break;
      }

      case 'statue_antique': {
        // Stepped marble museum plinth + fluted pedestal + classical sculpted bust
        const baseStep = new THREE.Mesh(this.box(0.64, 0.1, 0.64), this.marbleMat);
        baseStep.position.y = 0.05;
        baseStep.castShadow = true;
        inner.add(baseStep);
        const ped = new THREE.Mesh(this.cyl(0.24, 0.27, 0.68), this.marbleMat);
        ped.position.y = 0.44;
        ped.castShadow = true;
        ped.receiveShadow = true;
        inner.add(ped);
        const cap = new THREE.Mesh(this.box(0.56, 0.07, 0.56), this.marbleMat);
        cap.position.y = 0.81;
        inner.add(cap);
        const brassRing = new THREE.Mesh(this.cyl(0.14, 0.16, 0.05), this.brassMat);
        brassRing.position.y = 0.87;
        inner.add(brassRing);
        // Sculpted draped shoulders & torso
        const torso = new THREE.Mesh(this.box(0.46, 0.34, 0.26), this.marbleMat);
        torso.position.y = 1.08;
        torso.castShadow = true;
        inner.add(torso);
        const sash = new THREE.Mesh(this.box(0.48, 0.1, 0.28), this.clothMats.ivory);
        sash.position.set(0, 1.08, 0);
        sash.rotation.z = 0.45;
        inner.add(sash);
        const neck = new THREE.Mesh(this.cyl(0.08, 0.095, 0.14), this.marbleMat);
        neck.position.y = 1.3;
        inner.add(neck);
        const head = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.15, 16, 16)), this.marbleMat);
        head.scale.set(0.92, 1.12, 0.96);
        head.position.y = 1.48;
        head.castShadow = true;
        inner.add(head);
        const laurel = new THREE.Mesh(this.reg(new THREE.TorusGeometry(0.145, 0.022, 6, 16)), this.brassMat);
        laurel.rotation.x = Math.PI / 2 - 0.18;
        laurel.position.set(0, 1.54, 0);
        inner.add(laurel);
        break;
      }

      case 'jukebox': {
        const body = new THREE.Mesh(this.box(0.7, 1.18, 0.5), this.mahoganyMat);
        body.position.y = 0.59;
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        const arch = new THREE.Mesh(this.cyl(0.34, 0.34, 0.48), this.lampShadeAmber);
        arch.rotation.x = Math.PI / 2;
        arch.position.set(0, 1.18, 0);
        inner.add(arch);
        // Chrome speaker grille & neon side tubes
        const grille = new THREE.Mesh(this.box(0.42, 0.44, 0.05), this.brassMat);
        grille.position.set(0, 0.55, 0.25);
        inner.add(grille);
        for (const sx of [-0.32, 0.32]) {
          const neon = new THREE.Mesh(this.cyl(0.03, 0.03, 0.96), this.lampShadeGreen);
          neon.position.set(sx, 0.62, 0.24);
          inner.add(neon);
        }
        break;
      }

      case 'staff_coffee_machine': {
        // Realistic Italian Commercial Espresso Bar Station (La Marzocco / Faema style!)
        const redEnamelMat = this.reg(
          new THREE.MeshStandardMaterial({
            color: '#9E1F24',
            roughness: 0.22,
            metalness: 0.32,
            envMapIntensity: 1.2,
          })
        );
        const darkCharcoalMat = this.reg(
          new THREE.MeshStandardMaterial({ color: '#1F1B1A', roughness: 0.45, metalness: 0.35 })
        );
        const coffeeBeanMat = this.reg(
          new THREE.MeshStandardMaterial({ color: '#3D2314', roughness: 0.62, metalness: 0.08 })
        );
        const porcelainMat = this.reg(
          new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.16, metalness: 0.04 })
        );

        // Barista walnut storage cabinet with recessed front doors & brass pulls
        const cab = new THREE.Mesh(this.box(0.84, 0.82, 0.68), this.mahoganyMat);
        cab.position.y = 0.41;
        cab.castShadow = true;
        cab.receiveShadow = true;
        inner.add(cab);
        for (const dx of [-0.19, 0.19]) {
          const doorPanel = new THREE.Mesh(this.box(0.34, 0.62, 0.03), this.woodMat);
          doorPanel.position.set(dx, 0.42, 0.34);
          inner.add(doorPanel);
          const knob = new THREE.Mesh(this.cyl(0.018, 0.018, 0.04), this.brassMat);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(dx > 0 ? 0.06 : -0.06, 0.52, 0.365);
          inner.add(knob);
        }
        // Carrara marble barista countertop
        const slab = new THREE.Mesh(this.box(0.9, 0.06, 0.74), this.marbleMat);
        slab.position.y = 0.85;
        slab.receiveShadow = true;
        inner.add(slab);

        // Main Espresso Machine (shifted slightly left to leave room for the bean grinder on right!)
        const ex = -0.1;
        // Machine rear boiler housing (crimson enamel + polished walnut side panels)
        const rearBody = new THREE.Mesh(this.box(0.56, 0.42, 0.34), redEnamelMat);
        rearBody.position.set(ex, 1.13, -0.1);
        rearBody.castShadow = true;
        inner.add(rearBody);
        for (const sx of [-0.295, 0.295]) {
          const cheek = new THREE.Mesh(this.box(0.035, 0.44, 0.44), this.woodMat);
          cheek.position.set(ex + sx, 1.12, -0.04);
          cheek.castShadow = true;
          inner.add(cheek);
        }
        // Upper chrome fascia overhang (brew deck ceiling)
        const upperBrow = new THREE.Mesh(this.box(0.56, 0.18, 0.18), this.steelMat);
        upperBrow.position.set(ex, 1.25, 0.13);
        upperBrow.castShadow = true;
        inner.add(upperBrow);
        // Slotted stainless drip tray protruding in front (+Z)
        const dripBase = new THREE.Mesh(this.box(0.56, 0.07, 0.24), darkCharcoalMat);
        dripBase.position.set(ex, 0.915, 0.14);
        inner.add(dripBase);
        const dripGrate = new THREE.Mesh(this.box(0.52, 0.02, 0.18), this.steelMat);
        dripGrate.position.set(ex, 0.955, 0.14);
        inner.add(dripGrate);

        // Twin Chrome Group Heads + Black-Handled Portafilters + Porcelain Espresso Cups!
        for (const gx of [-0.13, 0.13]) {
          const groupHead = new THREE.Mesh(this.cyl(0.055, 0.05, 0.09), this.steelMat);
          groupHead.position.set(ex + gx, 1.14, 0.14);
          inner.add(groupHead);
          const portaBasket = new THREE.Mesh(this.cyl(0.044, 0.038, 0.045), this.brassMat);
          portaBasket.position.set(ex + gx, 1.09, 0.14);
          inner.add(portaBasket);
          const portaHandle = new THREE.Mesh(this.cyl(0.016, 0.022, 0.16), darkCharcoalMat);
          portaHandle.rotation.x = Math.PI / 2 - 0.15;
          portaHandle.position.set(ex + gx, 1.08, 0.23);
          inner.add(portaHandle);
          // White porcelain saucer & espresso cup sitting cleanly on drip grate
          const saucer = new THREE.Mesh(this.cyl(0.06, 0.045, 0.014), porcelainMat);
          saucer.position.set(ex + gx, 0.97, 0.14);
          const cup = new THREE.Mesh(this.cyl(0.042, 0.03, 0.068), porcelainMat);
          cup.position.set(ex + gx, 1.005, 0.14);
          const espressoTop = new THREE.Mesh(this.cyl(0.036, 0.036, 0.01), coffeeBeanMat);
          espressoTop.position.set(ex + gx, 1.036, 0.14);
          inner.add(saucer, cup, espressoTop);
        }

        // Dual Round Brass Pressure Gauges on front chrome fascia
        for (const px of [-0.17, 0.17]) {
          const gaugeRim = new THREE.Mesh(this.cyl(0.038, 0.038, 0.025), this.brassMat);
          gaugeRim.rotation.x = Math.PI / 2;
          gaugeRim.position.set(ex + px, 1.26, 0.22);
          const gaugeFace = new THREE.Mesh(this.cyl(0.03, 0.03, 0.028), porcelainMat);
          gaugeFace.rotation.x = Math.PI / 2;
          gaugeFace.position.set(ex + px, 1.26, 0.223);
          inner.add(gaugeRim, gaugeFace);
        }
        // Subtle emerald power pilot light + angled stainless steam wand
        const powerDot = new THREE.Mesh(this.cyl(0.014, 0.014, 0.02), this.lampShadeGreen);
        powerDot.rotation.x = Math.PI / 2;
        powerDot.position.set(ex, 1.26, 0.225);
        inner.add(powerDot);
        const steamWand = new THREE.Mesh(this.cyl(0.01, 0.01, 0.22), this.steelMat);
        steamWand.position.set(ex - 0.24, 1.09, 0.17);
        steamWand.rotation.z = 0.25;
        steamWand.rotation.x = 0.2;
        inner.add(steamWand);

        // Chrome Cup-Warmer Gallery Rail & Stacked Ceramic Cups on Top!
        const railBars: Array<[number, number, number, number, number, number]> = [
          [0.58, 0.018, 0.018, ex, 1.4, -0.25],
          [0.018, 0.018, 0.36, ex - 0.28, 1.4, -0.07],
          [0.018, 0.018, 0.36, ex + 0.28, 1.4, -0.07],
        ];
        for (const [bw, bh, bd, bx, by, bz] of railBars) {
          const r = new THREE.Mesh(this.box(bw, bh, bd), this.brassMat);
          r.position.set(bx, by, bz);
          inner.add(r);
        }
        for (const [cx, cz] of [
          [-0.14, -0.14],
          [0.02, -0.14],
          [0.16, -0.12],
          [-0.06, -0.02],
        ]) {
          const topCup = new THREE.Mesh(this.cyl(0.042, 0.036, 0.075), porcelainMat);
          topCup.position.set(ex + cx, 1.38, cz);
          inner.add(topCup);
        }

        // Conical Espresso Grinder with Transparent Bean Hopper on Right Side!
        const grx = 0.31;
        const grBase = new THREE.Mesh(this.cyl(0.075, 0.09, 0.28), darkCharcoalMat);
        grBase.position.set(grx, 1.02, -0.02);
        grBase.castShadow = true;
        inner.add(grBase);
        const hopperGlass = new THREE.Mesh(this.cyl(0.1, 0.055, 0.22), this.glassMat);
        hopperGlass.position.set(grx, 1.27, -0.02);
        inner.add(hopperGlass);
        const beansCore = new THREE.Mesh(this.cyl(0.082, 0.048, 0.14), coffeeBeanMat);
        beansCore.position.set(grx, 1.23, -0.02);
        inner.add(beansCore);
        const hopperLid = new THREE.Mesh(this.cyl(0.105, 0.105, 0.025), darkCharcoalMat);
        hopperLid.position.set(grx, 1.39, -0.02);
        inner.add(hopperLid);
        break;
      }

      case 'waiting_bench': {
        // Two Point queue comfort velvet/leather bench facing +Z
        const base = new THREE.Mesh(this.box(w - 0.16, 0.14, 0.56), this.woodMat);
        base.position.y = 0.34;
        base.castShadow = true;
        inner.add(base);
        for (const lx of [-(w / 2 - 0.2), w / 2 - 0.2]) {
          for (const lz of [-0.22, 0.22]) {
            const leg = new THREE.Mesh(this.cyl(0.04, 0.03, 0.32), this.brassMat);
            leg.position.set(lx, 0.16, lz);
            inner.add(leg);
          }
          const arm = new THREE.Mesh(this.box(0.1, 0.26, 0.58), this.mahoganyMat);
          arm.position.set(lx, 0.54, 0);
          arm.castShadow = true;
          inner.add(arm);
        }
        const cushion = new THREE.Mesh(this.box(w - 0.24, 0.14, 0.52), this.leatherMat);
        cushion.position.set(0, 0.46, 0.02);
        cushion.castShadow = true;
        cushion.receiveShadow = true;
        inner.add(cushion);
        const backrest = new THREE.Mesh(this.box(w - 0.22, 0.48, 0.14), this.leatherMat);
        backrest.position.set(0, 0.72, -0.22);
        backrest.castShadow = true;
        inner.add(backrest);
        break;
      }

      case 'trash_bin': {
        // Sleek stainless & brass sensor hygiene bin
        const body = new THREE.Mesh(this.cyl(0.24, 0.21, 0.72), this.steelMat);
        body.position.y = 0.36;
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        const ring = new THREE.Mesh(this.cyl(0.26, 0.26, 0.08), this.brassMat);
        ring.position.y = 0.72;
        inner.add(ring);
        const dome = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), this.steelMat);
        dome.position.y = 0.74;
        inner.add(dome);
        const sensor = new THREE.Mesh(this.box(0.09, 0.035, 0.03), this.lampShadeGreen);
        sensor.position.set(0, 0.73, 0.25);
        inner.add(sensor);
        break;
      }

      case 'dessert_vending': {
        // Illuminated Parisian patisserie vitrine showcase with brass corner posts & layered pastries!
        const lower = new THREE.Mesh(this.box(0.86, 0.62, 0.68), this.mahoganyMat);
        lower.position.y = 0.31;
        lower.castShadow = true;
        lower.receiveShadow = true;
        inner.add(lower);
        const marbleBase = new THREE.Mesh(this.box(0.9, 0.06, 0.72), this.marbleMat);
        marbleBase.position.y = 0.65;
        inner.add(marbleBase);
        // 4 Brass corner frame posts for vitrine
        for (const [px, pz] of [
          [-0.4, -0.3],
          [0.4, -0.3],
          [-0.4, 0.3],
          [0.4, 0.3],
        ]) {
          const post = new THREE.Mesh(this.box(0.04, 0.78, 0.04), this.brassMat);
          post.position.set(px, 1.07, pz);
          inner.add(post);
        }
        const vitrine = new THREE.Mesh(this.box(0.82, 0.74, 0.62), this.glassMat);
        vitrine.position.y = 1.05;
        inner.add(vitrine);
        const topTrim = new THREE.Mesh(this.box(0.88, 0.07, 0.68), this.brassMat);
        topTrim.position.y = 1.46;
        inner.add(topTrim);
        const creamMat = this.reg(new THREE.MeshStandardMaterial({ color: '#FFF7E8', roughness: 0.45 }));
        const berryMat = this.reg(new THREE.MeshStandardMaterial({ color: '#D93B48', roughness: 0.32 }));
        const cakeColors = ['#F29CB0', '#F5D378', '#6B3820', '#8BD99E'];
        for (let i = 0; i < 4; i++) {
          const cx = i % 2 === 0 ? -0.19 : 0.19;
          const cy = i < 2 ? 0.76 : 1.12;
          const plate = new THREE.Mesh(this.cyl(0.14, 0.13, 0.02), this.marbleMat);
          plate.position.set(cx, cy - 0.04, 0.04);
          const cake = new THREE.Mesh(
            this.cyl(0.11, 0.11, 0.09),
            this.reg(new THREE.MeshStandardMaterial({ color: cakeColors[i], roughness: 0.42 }))
          );
          cake.position.set(cx, cy + 0.01, 0.04);
          const icing = new THREE.Mesh(this.cyl(0.108, 0.108, 0.025), creamMat);
          icing.position.set(cx, cy + 0.065, 0.04);
          const cherry = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.028, 8, 8)), berryMat);
          cherry.position.set(cx, cy + 0.095, 0.04);
          inner.add(plate, cake, icing, cherry);
        }
        const shelf = new THREE.Mesh(this.box(0.76, 0.03, 0.52), this.marbleMat);
        shelf.position.y = 1.04;
        inner.add(shelf);
        break;
      }

      case 'ac_tower': {
        // Retro vintage brass-trimmed standing climate control unit
        const body = new THREE.Mesh(this.box(0.62, 1.56, 0.44), this.marbleMat);
        body.position.y = 0.78;
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        const trimTop = new THREE.Mesh(this.box(0.66, 0.07, 0.48), this.brassMat);
        trimTop.position.y = 1.58;
        inner.add(trimTop);
        // Cool airflow louver vents on front (+Z)
        for (let vy = 0.96; vy <= 1.38; vy += 0.1) {
          const vent = new THREE.Mesh(this.box(0.46, 0.035, 0.04), this.steelMat);
          vent.position.set(0, vy, 0.22);
          inner.add(vent);
        }
        const tempLed = new THREE.Mesh(
          this.box(0.16, 0.07, 0.03),
          this.reg(new THREE.MeshStandardMaterial({ color: '#8BE9FD', emissive: '#34C8F2', emissiveIntensity: 1.6 }))
        );
        tempLed.position.set(0, 0.74, 0.22);
        inner.add(tempLed);
        break;
      }

      case 'aquarium_display': {
        // Two Point luxury glowing tropical coral reef aquarium!
        const stand = new THREE.Mesh(this.box(w - 0.12, 0.68, 0.64), this.mahoganyMat);
        stand.position.y = 0.34;
        stand.castShadow = true;
        stand.receiveShadow = true;
        inner.add(stand);
        const brassMid = new THREE.Mesh(this.box(w - 0.06, 0.06, 0.68), this.brassMat);
        brassMid.position.y = 0.71;
        inner.add(brassMid);
        // Glowing water & fish core
        const tankCore = new THREE.Mesh(this.box(w - 0.18, 0.88, 0.52), this.aquariumMat);
        tankCore.position.y = 1.18;
        inner.add(tankCore);
        // Reflective glass outer shell
        const tankGlass = new THREE.Mesh(this.box(w - 0.12, 0.92, 0.58), this.glassMat);
        tankGlass.position.y = 1.18;
        inner.add(tankGlass);
        const hood = new THREE.Mesh(this.box(w - 0.06, 0.12, 0.66), this.mahoganyMat);
        hood.position.y = 1.7;
        hood.castShadow = true;
        inner.add(hood);
        const hoodRim = new THREE.Mesh(this.box(w - 0.04, 0.04, 0.68), this.brassMat);
        hoodRim.position.y = 1.64;
        inner.add(hoodRim);
        break;
      }

      case 'decor_sakura_tree': {
        // Lush indoor blooming Kyoto weeping sakura tree with mossy planter, branches & hanging paper lanterns!
        const planter = new THREE.Mesh(this.box(0.88, 0.4, 0.88), this.mahoganyMat);
        planter.position.y = 0.2;
        planter.castShadow = true;
        inner.add(planter);
        const planterRim = new THREE.Mesh(this.box(0.94, 0.06, 0.94), this.woodMat);
        planterRim.position.y = 0.42;
        inner.add(planterRim);
        const mossBed = new THREE.Mesh(this.box(0.78, 0.05, 0.78), this.plantMat);
        mossBed.position.y = 0.43;
        inner.add(mossBed);
        // Main gnarled trunk + 2 angled primary branches
        const trunk = new THREE.Mesh(this.cyl(0.1, 0.18, 1.32), this.mahoganyMat);
        trunk.position.set(0, 0.96, 0);
        trunk.rotation.z = 0.06;
        trunk.castShadow = true;
        inner.add(trunk);
        const branchL = new THREE.Mesh(this.cyl(0.055, 0.09, 0.68), this.mahoganyMat);
        branchL.position.set(-0.26, 1.48, 0.12);
        branchL.rotation.z = 0.62;
        inner.add(branchL);
        const branchR = new THREE.Mesh(this.cyl(0.055, 0.09, 0.68), this.mahoganyMat);
        branchR.position.set(0.28, 1.52, -0.1);
        branchR.rotation.z = -0.58;
        inner.add(branchR);

        const blossomMat = this.reg(
          new THREE.MeshStandardMaterial({
            color: '#F7A8BE',
            emissive: '#E07596',
            emissiveIntensity: 0.22,
            roughness: 0.72,
          })
        );
        const lightBlossomMat = this.reg(
          new THREE.MeshStandardMaterial({
            color: '#FFD8E6',
            emissive: '#F29CB8',
            emissiveIntensity: 0.28,
            roughness: 0.68,
          })
        );
        const puffs: Array<[number, number, number, number, boolean]> = [
          [0, 1.94, 0, 0.52, false],
          [-0.46, 1.72, 0.24, 0.42, true],
          [0.48, 1.76, -0.2, 0.44, false],
          [0.24, 1.6, 0.4, 0.36, true],
          [-0.36, 1.68, -0.32, 0.38, false],
          [0.05, 1.74, -0.36, 0.34, true],
        ];
        for (const [px, py, pz, pr, light] of puffs) {
          const puff = new THREE.Mesh(this.reg(new THREE.DodecahedronGeometry(pr, 1)), light ? lightBlossomMat : blossomMat);
          puff.position.set(px, py, pz);
          puff.castShadow = true;
          inner.add(puff);
        }
        // Tiny warm glowing Kyoto lanterns dangling from branches
        for (const [lx, ly, lz] of [
          [-0.42, 1.32, 0.22],
          [0.42, 1.35, 0.16],
        ]) {
          const lnt = new THREE.Mesh(this.cyl(0.065, 0.065, 0.14), this.lampShadeAmber);
          lnt.position.set(lx, ly, lz);
          inner.add(lnt);
        }
        break;
      }

      case 'decor_golden_cat': {
        // Sculpted Golden Maneki-neko lucky cat with ears, eyes, whiskers, koban gold coin & crimson brocade cushion!
        const inkMat = this.reg(new THREE.MeshStandardMaterial({ color: '#181210', roughness: 0.4 }));
        const crimsonMat = this.reg(new THREE.MeshStandardMaterial({ color: '#B8252E', roughness: 0.42 }));
        const stand = new THREE.Mesh(this.box(0.6, 0.48, 0.6), this.mahoganyMat);
        stand.position.y = 0.24;
        stand.castShadow = true;
        inner.add(stand);
        const standTrim = new THREE.Mesh(this.box(0.64, 0.04, 0.64), this.brassMat);
        standTrim.position.y = 0.5;
        inner.add(standTrim);
        const cushion = new THREE.Mesh(this.box(0.54, 0.11, 0.54), crimsonMat);
        cushion.position.y = 0.57;
        inner.add(cushion);
        // Sculpted plump cat body & head
        const catBody = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.23, 14, 14)), this.brassMat);
        catBody.scale.set(1.0, 1.15, 0.94);
        catBody.position.y = 0.85;
        catBody.castShadow = true;
        inner.add(catBody);
        const catHead = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.2, 14, 14)), this.brassMat);
        catHead.scale.set(1.06, 0.94, 0.96);
        catHead.position.y = 1.19;
        catHead.castShadow = true;
        inner.add(catHead);
        // Triangular pointed cat ears!
        for (const ex of [-0.13, 0.13]) {
          const ear = new THREE.Mesh(this.reg(new THREE.ConeGeometry(0.075, 0.16, 4)), this.brassMat);
          ear.position.set(ex, 1.38, 0);
          ear.rotation.z = ex < 0 ? 0.28 : -0.28;
          inner.add(ear);
          const innerEar = new THREE.Mesh(this.reg(new THREE.ConeGeometry(0.042, 0.1, 4)), crimsonMat);
          innerEar.position.set(ex, 1.36, 0.032);
          innerEar.rotation.z = ex < 0 ? 0.28 : -0.28;
          inner.add(innerEar);
        }
        // Cute face details facing +Z (eyes + nose)
        for (const fx of [-0.075, 0.075]) {
          const eye = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.024, 8, 8)), inkMat);
          eye.position.set(fx, 1.21, 0.185);
          inner.add(eye);
        }
        const nose = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.02, 8, 8)), crimsonMat);
        nose.position.set(0, 1.16, 0.195);
        inner.add(nose);
        // Raised beckoning paw + resting paw holding oval gold Koban coin!
        const raisedPaw = new THREE.Mesh(this.cyl(0.052, 0.058, 0.26), this.brassMat);
        raisedPaw.position.set(0.21, 1.16, 0.1);
        raisedPaw.rotation.z = -0.25;
        raisedPaw.rotation.x = 0.2;
        inner.add(raisedPaw);
        const koban = new THREE.Mesh(this.cyl(0.095, 0.095, 0.035), this.lampShadeAmber);
        koban.rotation.x = Math.PI / 2;
        koban.scale.set(0.75, 1, 1.25);
        koban.position.set(-0.04, 0.85, 0.22);
        inner.add(koban);
        // Crimson collar + golden shrine bell
        const collar = new THREE.Mesh(this.reg(new THREE.TorusGeometry(0.16, 0.032, 8, 16)), crimsonMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 1.02;
        inner.add(collar);
        const bell = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.048, 10, 10)), this.lampShadeAmber);
        bell.position.set(0, 0.99, 0.175);
        inner.add(bell);
        break;
      }

      case 'decor_wine_cellar': {
        // Illuminated oak & mahogany temperature-controlled wine & sake cellar
        const cabinet = new THREE.Mesh(this.box(w - 0.12, 1.72, 0.62), this.mahoganyMat);
        cabinet.position.y = 0.86;
        cabinet.castShadow = true;
        cabinet.receiveShadow = true;
        inner.add(cabinet);
        const glassDoor = new THREE.Mesh(this.box(w - 0.24, 1.48, 0.05), this.glassMat);
        glassDoor.position.set(0, 0.88, 0.31);
        inner.add(glassDoor);
        const bottleMat = this.reg(new THREE.MeshStandardMaterial({ color: '#1F4B2C', roughness: 0.22, metalness: 0.25 }));
        for (let row = 0; row < 3; row++) {
          const shelf = new THREE.Mesh(this.box(w - 0.22, 0.04, 0.48), this.oakMat);
          shelf.position.set(0, 0.42 + row * 0.44, 0.02);
          inner.add(shelf);
          for (let col = -3; col <= 3; col++) {
            const b = new THREE.Mesh(this.cyl(0.045, 0.045, 0.26), bottleMat);
            b.position.set(col * 0.22, 0.57 + row * 0.44, 0.06);
            inner.add(b);
          }
        }
        const crown = new THREE.Mesh(this.box(w - 0.06, 0.08, 0.68), this.brassMat);
        crown.position.y = 1.76;
        inner.add(crown);
        break;
      }

      case 'decor_fountain': {
        // Tiered European Carrara marble courtyard fountain
        const basin = new THREE.Mesh(this.cyl(0.86, 0.92, 0.34), this.marbleMat);
        basin.position.y = 0.17;
        basin.castShadow = true;
        basin.receiveShadow = true;
        inner.add(basin);
        const water = new THREE.Mesh(this.cyl(0.76, 0.76, 0.06), this.aquariumMat);
        water.position.y = 0.33;
        inner.add(water);
        const col1 = new THREE.Mesh(this.cyl(0.18, 0.24, 0.78), this.marbleMat);
        col1.position.y = 0.72;
        col1.castShadow = true;
        inner.add(col1);
        const tier2 = new THREE.Mesh(this.cyl(0.46, 0.28, 0.18), this.marbleMat);
        tier2.position.y = 1.14;
        inner.add(tier2);
        const spire = new THREE.Mesh(this.cyl(0.08, 0.12, 0.42), this.brassMat);
        spire.position.y = 1.44;
        inner.add(spire);
        break;
      }

      case 'decor_koi_pond': {
        // Kairosoft Limited Zen Stone Koi Pond with swimming orange & white koi!
        const stoneRim = new THREE.Mesh(this.box(w - 0.08, 0.28, d - 0.08), this.marbleMat);
        stoneRim.position.y = 0.14;
        stoneRim.castShadow = true;
        stoneRim.receiveShadow = true;
        inner.add(stoneRim);
        const pondWater = new THREE.Mesh(this.box(w - 0.3, 0.06, d - 0.3), this.aquariumMat);
        pondWater.position.y = 0.27;
        inner.add(pondWater);
        // Zen stone lantern & bamboo spout
        const lanternPost = new THREE.Mesh(this.cyl(0.1, 0.14, 0.72), this.marbleMat);
        lanternPost.position.set(-0.62, 0.5, -0.58);
        inner.add(lanternPost);
        const lanternGlow = new THREE.Mesh(this.box(0.22, 0.22, 0.22), this.lampShadeAmber);
        lanternGlow.position.set(-0.62, 0.96, -0.58);
        inner.add(lanternGlow);
        const lanternCap = new THREE.Mesh(this.cyl(0.06, 0.28, 0.16), this.marbleMat);
        lanternCap.position.set(-0.62, 1.14, -0.58);
        inner.add(lanternCap);
        // Bright koi fish silhouettes near surface
        const koiMat = this.reg(new THREE.MeshStandardMaterial({ color: '#FF6A2B', emissive: '#FF551A', emissiveIntensity: 0.45 }));
        for (const [kx, kz, rot] of [
          [0.2, 0.18, 0.4],
          [-0.18, 0.36, -0.9],
          [0.34, -0.24, 1.6],
        ]) {
          const koi = new THREE.Mesh(this.box(0.24, 0.05, 0.09), koiMat);
          koi.position.set(kx, 0.31, kz);
          koi.rotation.y = rot;
          inner.add(koi);
        }
        break;
      }

      case 'decor_grand_piano': {
        // Kairosoft Limited Concert Grand Piano with open lid & ivory keyboard!
        const glossyBlack = this.reg(
          new THREE.MeshStandardMaterial({ color: '#181414', roughness: 0.16, metalness: 0.18, envMapIntensity: 1.3 })
        );
        for (const [lx, lz] of [
          [-0.65, 0.45],
          [0.65, 0.45],
          [-0.2, -0.68],
        ]) {
          const leg = new THREE.Mesh(this.cyl(0.055, 0.04, 0.68), glossyBlack);
          leg.position.set(lx, 0.34, lz);
          leg.castShadow = true;
          inner.add(leg);
        }
        const body = new THREE.Mesh(this.box(1.52, 0.26, 1.48), glossyBlack);
        body.position.set(0, 0.8, -0.05);
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);
        // Raised grand piano lid propped by brass rod
        const lid = new THREE.Mesh(this.box(1.48, 0.05, 1.36), glossyBlack);
        lid.position.set(-0.18, 1.24, -0.1);
        lid.rotation.z = 0.42;
        lid.castShadow = true;
        inner.add(lid);
        const propStick = new THREE.Mesh(this.cyl(0.015, 0.015, 0.62), this.brassMat);
        propStick.position.set(0.45, 1.2, -0.1);
        inner.add(propStick);
        // Ivory keys facing +Z
        const keys = new THREE.Mesh(this.box(1.28, 0.06, 0.22), this.marbleMat);
        keys.position.set(0, 0.78, 0.72);
        inner.add(keys);
        // Brass pedal lyre
        const lyre = new THREE.Mesh(this.box(0.24, 0.06, 0.12), this.brassMat);
        lyre.position.set(0, 0.12, 0.42);
        inner.add(lyre);
        break;
      }

      case 'decor_sushi_bar': {
        // Kairosoft Limited Hinoki Cypress Master Sushi Station!
        const counter = new THREE.Mesh(this.box(w - 0.06, 0.9, d - 0.1), this.oakMat);
        counter.position.y = 0.45;
        counter.castShadow = true;
        counter.receiveShadow = true;
        inner.add(counter);
        // Glass refrigerated sashimi neta showcase facing +Z
        const netaCase = new THREE.Mesh(this.box(w - 0.24, 0.3, 0.34), this.glassMat);
        netaCase.position.set(0, 1.05, 0.22);
        inner.add(netaCase);
        // Colorful sashimi cuts inside showcase (salmon, tuna, tamago)
        const fishCols = ['#F57A5B', '#D93B48', '#F7D259', '#FFF2E0'];
        for (let i = 0; i < 4; i++) {
          const cut = new THREE.Mesh(
            this.box(0.32, 0.08, 0.18),
            this.reg(new THREE.MeshStandardMaterial({ color: fishCols[i], roughness: 0.35 }))
          );
          cut.position.set(-0.56 + i * 0.38, 0.95, 0.22);
          inner.add(cut);
        }
        // Overhead cedar noren beam with hanging red-gold lanterns
        const beam = new THREE.Mesh(this.box(w, 0.12, 0.14), this.mahoganyMat);
        beam.position.set(0, 2.28, 0.28);
        inner.add(beam);
        for (const lx of [-0.55, 0.55]) {
          const lantern = new THREE.Mesh(this.cyl(0.11, 0.11, 0.26), this.lampShadeAmber);
          lantern.position.set(lx, 2.08, 0.28);
          inner.add(lantern);
        }
        break;
      }

      case 'decor_imperial_chandelier': {
        // Kairosoft Limited Multi-Tier Versailles Diamond Chandelier (ceiling mounted!)
        const chain = new THREE.Mesh(this.cyl(0.035, 0.035, 0.8), this.brassMat);
        chain.position.y = 3.2;
        inner.add(chain);
        for (const [rad, yPos, count] of [
          [0.64, 2.75, 8],
          [0.38, 2.48, 6],
        ] as const) {
          const ring = new THREE.Mesh(this.reg(new THREE.TorusGeometry(rad, 0.045, 8, 22)), this.brassMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = yPos;
          inner.add(ring);
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2;
            const bulb = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.085, 8, 8)), this.lampBulbMat);
            bulb.position.set(Math.cos(ang) * rad, yPos + 0.07, Math.sin(ang) * rad);
            inner.add(bulb);
          }
        }
        const crystalDrop = new THREE.Mesh(this.reg(new THREE.OctahedronGeometry(0.16, 0)), this.lampBulbMat);
        crystalDrop.position.y = 2.22;
        inner.add(crystalDrop);
        break;
      }

      case 'chandelier': {
        const chain = new THREE.Mesh(this.cyl(0.03, 0.03, 0.9), this.brassMat);
        chain.position.y = 3.1;
        inner.add(chain);
        const ring = new THREE.Mesh(this.reg(new THREE.TorusGeometry(0.45, 0.04, 8, 18)), this.brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 2.68;
        inner.add(ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const bulb = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.08, 8, 8)), this.lampBulbMat);
          bulb.position.set(Math.cos(ang) * 0.45, 2.75, Math.sin(ang) * 0.45);
          inner.add(bulb);
        }
        break;
      }

      case 'cctv': {
        const cam = new THREE.Mesh(this.box(0.24, 0.14, 0.32), this.steelMat);
        cam.position.set(0, 2.35, 0);
        inner.add(cam);
        const led = new THREE.Mesh(
          this.reg(new THREE.SphereGeometry(0.04, 6, 6)),
          this.reg(new THREE.MeshBasicMaterial({ color: '#FF453A' }))
        );
        led.position.set(0, 2.35, 0.17);
        inner.add(led);
        break;
      }

      case 'sprinkler': {
        const disc = new THREE.Mesh(this.cyl(0.18, 0.18, 0.06), this.brassMat);
        disc.position.y = 2.8;
        inner.add(disc);
        break;
      }
    }

    return g;
  }

  buildGhostMesh(type: FurnitureType, valid: boolean, width = 1, depth = 1): THREE.Group {
    const mock: PlacedFurniture = {
      id: 'ghost',
      type,
      tileX: 0,
      tileZ: 0,
      rotation: 0,
      width,
      depth,
      seats: 0,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: 0,
      trendiness: 0,
      atmosphere: 0,
      auraRadius: 0,
      burnerSlots: 0,
      cost: 0,
    };
    const g = this.buildMesh(mock);
    g.position.set(0, 0, 0);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: valid ? '#38D97A' : '#F0564A',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).material = ghostMat;
        (obj as THREE.Mesh).castShadow = false;
      }
    });

    // Crisp bright 3D Front-Direction Arrow pointing toward local +Z (front of object)!
    const arrowGroup = new THREE.Group();
    const outlineMat = new THREE.MeshBasicMaterial({
      color: '#1A110B',
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const arrowMat = new THREE.MeshBasicMaterial({
      color: valid ? '#FFE055' : '#FF7A70',
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });

    const frontEdgeZ = depth / 2 + 0.14;
    // Dark outline base (renderOrder 24 — always drawn UNDER the golden arrow!)
    const shaftOutline = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.48), outlineMat);
    shaftOutline.position.set(0, 0.12, frontEdgeZ + 0.18);
    shaftOutline.renderOrder = 24;

    const headOutline = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.54, 4), outlineMat);
    headOutline.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    headOutline.scale.set(1, 1, 0.25);
    headOutline.position.set(0, 0.12, frontEdgeZ + 0.58);
    headOutline.renderOrder = 24;

    // Bright golden arrow core (renderOrder 26 — always drawn cleanly ON TOP!)
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.42), arrowMat);
    shaft.position.set(0, 0.15, frontEdgeZ + 0.18);
    shaft.renderOrder = 26;

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 4), arrowMat);
    head.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    head.scale.set(1, 1, 0.28);
    head.position.set(0, 0.15, frontEdgeZ + 0.56);
    head.renderOrder = 26;

    arrowGroup.add(shaftOutline, headOutline, shaft, head);
    arrowGroup.name = 'front_direction_arrow';
    g.add(arrowGroup);

    return g;
  }

  private buildChair(): THREE.Group {
    const ch = new THREE.Group();
    const frame = new THREE.Mesh(this.box(0.38, 0.05, 0.36), this.oakMat);
    frame.position.y = 0.35;
    frame.castShadow = true;
    ch.add(frame);
    const cushion = new THREE.Mesh(this.box(0.34, 0.045, 0.32), this.leatherMat);
    cushion.position.y = 0.39;
    ch.add(cushion);
    const back = new THREE.Mesh(this.box(0.38, 0.44, 0.06), this.woodMat);
    back.position.set(0, 0.6, -0.15);
    back.castShadow = true;
    ch.add(back);
    return ch;
  }

  private box(w: number, h: number, d: number): THREE.BoxGeometry {
    return this.reg(new THREE.BoxGeometry(w, h, d));
  }

  private cyl(rt: number, rb: number, h: number): THREE.CylinderGeometry {
    return this.reg(new THREE.CylinderGeometry(rt, rb, h, 14));
  }

  private reg<T extends { dispose: () => void }>(d: T): T {
    this.disposables.push(d);
    return d;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
