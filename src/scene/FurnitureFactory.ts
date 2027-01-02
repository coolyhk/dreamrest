import * as THREE from 'three';
import {
  createMasterpieceTextureSet,
  MASTERPIECE_TYPES,
  type MasterpieceType,
} from '../art/textures/masterpiecePaintings';
import {
  createAquariumBackdrop,
  createBrushedBrassPbr,
  createBrushedSteelPbr,
  createKitchenSubwayTile,
  createLeatherPbr,
  createMarblePbr,
  createPondBedPbr,
  createRakedGravelPbr,
  createTablecloth,
  createWaterSurfacePbr,
  createWoodGrainPbr,
  createZenGranitePbr,
  type PbrTextureSet,
} from '../art/textures/pbrGenerator';
import { getFurnitureWorldCenter, getSeatWorldPositions } from '../sim/gridMath';
import type { FurnitureType, PlacedFurniture, TableclothStyle } from '../sim/types';

const SKIP_CONTACT_AO_TYPES: ReadonlySet<FurnitureType> = new Set<FurnitureType>([
  ...Array.from(MASTERPIECE_TYPES),
  'chandelier',
  'decor_imperial_chandelier',
  'cctv',
  'sprinkler',
]);

export class FurnitureFactory {
  private readonly clothMats: Record<TableclothStyle, THREE.MeshStandardMaterial>;
  private readonly woodMat: THREE.MeshStandardMaterial;
  private readonly mahoganyMat: THREE.MeshStandardMaterial;
  private readonly oakMat: THREE.MeshStandardMaterial;
  private readonly hinokiMat: THREE.MeshStandardMaterial;
  private readonly brassMat: THREE.MeshStandardMaterial;
  private readonly steelMat: THREE.MeshStandardMaterial;
  private readonly marbleMat: THREE.MeshStandardMaterial;
  private readonly graniteMat: THREE.MeshStandardMaterial;
  private readonly gravelMat: THREE.MeshStandardMaterial;
  private readonly pondBedMat: THREE.MeshStandardMaterial;
  private readonly waterSurfaceMat: THREE.MeshPhysicalMaterial;
  private readonly waterStreamMat: THREE.MeshPhysicalMaterial;
  private readonly waterTexSet: PbrTextureSet;
  private readonly bambooMat: THREE.MeshStandardMaterial;
  private readonly mossMat: THREE.MeshStandardMaterial;
  private readonly leatherMat: THREE.MeshStandardMaterial;
  private readonly glassMat: THREE.MeshPhysicalMaterial;
  private readonly subwayMat: THREE.MeshStandardMaterial;
  private readonly lampShadeGreen: THREE.MeshStandardMaterial;
  private readonly lampShadeAmber: THREE.MeshStandardMaterial;
  private readonly lampBulbMat: THREE.MeshStandardMaterial;
  private readonly hoodLedMat: THREE.MeshStandardMaterial;
  private readonly stoveFlameMat: THREE.MeshStandardMaterial;
  private readonly plantMat: THREE.MeshStandardMaterial;
  private readonly potMat: THREE.MeshStandardMaterial;
  private readonly barkMat: THREE.MeshStandardMaterial;
  private readonly soilMat: THREE.MeshStandardMaterial;
  private readonly leafClusterMat: THREE.MeshStandardMaterial;
  private readonly sakuraClusterMat: THREE.MeshStandardMaterial;
  private readonly posScreenMat: THREE.MeshStandardMaterial;
  private readonly dirtyBadgeMat: THREE.MeshBasicMaterial;
  private readonly aquariumMat: THREE.MeshStandardMaterial;
  private readonly castIronMat: THREE.MeshStandardMaterial;
  private readonly darkSteelMat: THREE.MeshStandardMaterial;
  private readonly chromeMat: THREE.MeshStandardMaterial;
  private readonly copperMat: THREE.MeshStandardMaterial;
  private readonly porcelainMat: THREE.MeshStandardMaterial;
  private readonly enamelRedMat: THREE.MeshStandardMaterial;
  private readonly blueFlameMat: THREE.MeshStandardMaterial;
  private readonly ovenGlowMat: THREE.MeshStandardMaterial;
  private readonly fridgeInteriorMat: THREE.MeshStandardMaterial;
  private readonly soapFoamMat: THREE.MeshStandardMaterial;
  private readonly dishRackBlueMat: THREE.MeshStandardMaterial;
  private readonly butterGoldMat: THREE.MeshStandardMaterial;
  private readonly hkNeonPinkMat: THREE.MeshStandardMaterial;
  private readonly hkNeonCyanMat: THREE.MeshStandardMaterial;
  private readonly masterpieceMats = new Map<MasterpieceType, { mat: THREE.MeshStandardMaterial; aspect: number }>();
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly sharedResources = new Set<object>();
  private readonly boxCache = new Map<string, THREE.BoxGeometry>();
  private readonly cylCache = new Map<string, THREE.CylinderGeometry>();
  private readonly sphCache = new Map<string, THREE.SphereGeometry>();
  private readonly torusCache = new Map<string, THREE.TorusGeometry>();
  private readonly planeCache = new Map<string, THREE.PlaneGeometry>();
  private readonly matCache = new Map<string, THREE.Material>();
  private readonly ghostValidMat: THREE.MeshBasicMaterial;
  private readonly ghostInvalidMat: THREE.MeshBasicMaterial;
  private readonly arrowOutlineMat: THREE.MeshBasicMaterial;
  private readonly arrowValidMat: THREE.MeshBasicMaterial;
  private readonly arrowInvalidMat: THREE.MeshBasicMaterial;
  private readonly contactAoGeo: THREE.PlaneGeometry;
  private readonly contactAoMat: THREE.MeshBasicMaterial;
  private isConstructing = true;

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
    const granite = createZenGranitePbr();
    const gravel = createRakedGravelPbr();
    const pondBed = createPondBedPbr();
    const waterSurface = createWaterSurfacePbr();
    const leather = createLeatherPbr('burgundy');
    const aqua = createAquariumBackdrop();

    this.waterTexSet = waterSurface;

    for (const t of [
      peach,
      ivory,
      burgundy,
      subway,
      walnut,
      mahogany,
      oak,
      brass,
      steel,
      marble,
      granite,
      gravel,
      pondBed,
      waterSurface,
      leather,
    ]) {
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
    this.hinokiMat = this.reg(
      new THREE.MeshStandardMaterial({
        map: oak.map,
        bumpMap: oak.bumpMap,
        bumpScale: 0.016,
        color: '#F3DFBE',
        roughness: 0.46,
        metalness: 0.02,
        envMapIntensity: 0.78,
      })
    );
    this.brassMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...brass,
        color: '#E2BD6B',
        bumpScale: 0.014,
        roughness: 0.28,
        metalness: 0.66,
        emissive: '#2C200B',
        emissiveIntensity: 0.12,
        envMapIntensity: 1.35,
      })
    );
    this.steelMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...steel,
        color: '#D8DFE6',
        bumpScale: 0.015,
        roughness: 0.3,
        metalness: 0.52,
        emissive: '#22262C',
        emissiveIntensity: 0.14,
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
    this.graniteMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...granite,
        bumpScale: 0.032,
        roughness: 0.86,
        metalness: 0.04,
        envMapIntensity: 0.55,
      })
    );
    this.gravelMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...gravel,
        bumpScale: 0.038,
        roughness: 0.94,
        metalness: 0.01,
        envMapIntensity: 0.35,
      })
    );
    this.pondBedMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...pondBed,
        bumpScale: 0.04,
        roughness: 0.58,
        metalness: 0.06,
        envMapIntensity: 0.65,
      })
    );
    this.waterSurfaceMat = this.reg(
      new THREE.MeshPhysicalMaterial({
        map: waterSurface.map,
        bumpMap: waterSurface.bumpMap,
        bumpScale: 0.022,
        roughnessMap: waterSurface.roughnessMap,
        color: '#88DCE4',
        emissive: '#10444F',
        emissiveIntensity: 0.22,
        roughness: 0.07,
        metalness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        envMapIntensity: 1.65,
      })
    );
    this.waterStreamMat = this.reg(
      new THREE.MeshPhysicalMaterial({
        color: '#D8F8FF',
        emissive: '#7FD8EC',
        emissiveIntensity: 0.35,
        roughness: 0.05,
        metalness: 0.08,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    this.bambooMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#738C45',
        roughness: 0.42,
        metalness: 0.04,
        envMapIntensity: 0.72,
      })
    );
    this.mossMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#466B36',
        roughness: 0.92,
        metalness: 0.01,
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
        opacity: 0.34,
        reflectivity: 0.92,
        depthWrite: false,
        envMapIntensity: 1.45,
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
    this.hoodLedMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FFF8E8',
        emissive: '#FFE3B3',
        emissiveIntensity: 1.85,
        roughness: 0.18,
      })
    );
    this.stoveFlameMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FF9E3D',
        emissive: '#FF5E1A',
        emissiveIntensity: 2.4,
      })
    );
    this.plantMat = this.reg(new THREE.MeshStandardMaterial({ color: '#2F7A48', roughness: 0.88, metalness: 0.0 }));
    this.potMat = this.reg(new THREE.MeshStandardMaterial({ color: '#A35A3E', roughness: 0.74, envMapIntensity: 0.55 }));
    this.barkMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...walnut,
        color: '#4E372D',
        bumpScale: 0.036,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    this.soilMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#342419',
        roughness: 0.98,
        metalness: 0.0,
      })
    );
    const leafTex = this.createBotanicalLeafClusterTexture();
    this.leafClusterMat = this.reg(
      new THREE.MeshStandardMaterial({
        map: leafTex,
        alphaTest: 0.34,
        side: THREE.DoubleSide,
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.35,
      })
    );
    const sakuraTex = this.createSakuraClusterTexture();
    this.sakuraClusterMat = this.reg(
      new THREE.MeshStandardMaterial({
        map: sakuraTex,
        alphaTest: 0.32,
        side: THREE.DoubleSide,
        roughness: 0.8,
        metalness: 0.0,
        emissive: '#D87A9A',
        emissiveIntensity: 0.08,
        envMapIntensity: 0.32,
      })
    );
    const posTex = this.createPosScreenTexture();
    this.posScreenMat = this.reg(
      new THREE.MeshStandardMaterial({
        map: posTex,
        emissiveMap: posTex,
        emissive: '#D4F5FF',
        emissiveIntensity: 0.75,
        roughness: 0.22,
        metalness: 0.08,
      })
    );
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
    this.castIronMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#2F343D',
        roughness: 0.58,
        metalness: 0.38,
        envMapIntensity: 0.75,
      })
    );
    this.darkSteelMat = this.reg(
      new THREE.MeshStandardMaterial({
        ...steel,
        color: '#8894A4',
        bumpScale: 0.014,
        roughness: 0.36,
        metalness: 0.42,
        emissive: '#181C22',
        emissiveIntensity: 0.1,
        envMapIntensity: 1.0,
      })
    );
    this.chromeMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#F2F6FA',
        roughness: 0.16,
        metalness: 0.68,
        emissive: '#282E36',
        emissiveIntensity: 0.14,
        envMapIntensity: 1.45,
      })
    );
    this.copperMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#D98654',
        roughness: 0.26,
        metalness: 0.64,
        emissive: '#331A0C',
        emissiveIntensity: 0.14,
        envMapIntensity: 1.35,
      })
    );
    this.porcelainMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#F3EDE2',
        roughness: 0.18,
        metalness: 0.04,
        envMapIntensity: 0.9,
      })
    );
    this.enamelRedMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#A12228',
        roughness: 0.24,
        metalness: 0.28,
        envMapIntensity: 1.1,
      })
    );
    this.blueFlameMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#6CD4FF',
        emissive: '#1D94FF',
        emissiveIntensity: 1.55,
        roughness: 0.2,
      })
    );
    this.ovenGlowMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FFCA78',
        emissive: '#FF862A',
        emissiveIntensity: 1.75,
        roughness: 0.28,
      })
    );
    this.fridgeInteriorMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#E4F7FF',
        emissive: '#94DEF5',
        emissiveIntensity: 0.82,
        roughness: 0.26,
        metalness: 0.04,
      })
    );
    this.soapFoamMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#ECF6FA',
        roughness: 0.55,
        metalness: 0.02,
      })
    );
    this.dishRackBlueMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#2B6A9C',
        roughness: 0.5,
        metalness: 0.06,
      })
    );
    this.butterGoldMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#D6963A',
        roughness: 0.54,
        metalness: 0.04,
      })
    );
    this.hkNeonPinkMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FF3D8B',
        emissive: '#FF2A7A',
        emissiveIntensity: 1.9,
        roughness: 0.25,
        metalness: 0.1,
      })
    );
    this.hkNeonCyanMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#3CF2E8',
        emissive: '#22DFD4',
        emissiveIntensity: 1.75,
        roughness: 0.25,
        metalness: 0.1,
      })
    );

    const artTypes = Array.from(MASTERPIECE_TYPES) as MasterpieceType[];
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

    this.ghostValidMat = this.reg(
      new THREE.MeshBasicMaterial({ color: '#38D97A', transparent: true, opacity: 0.48, depthWrite: false })
    );
    this.ghostInvalidMat = this.reg(
      new THREE.MeshBasicMaterial({ color: '#F0564A', transparent: true, opacity: 0.48, depthWrite: false })
    );
    this.arrowOutlineMat = this.reg(
      new THREE.MeshBasicMaterial({ color: '#1A110B', side: THREE.DoubleSide, depthTest: false, depthWrite: false })
    );
    this.arrowValidMat = this.reg(
      new THREE.MeshBasicMaterial({ color: '#FFE055', side: THREE.DoubleSide, depthTest: false, depthWrite: false })
    );
    this.arrowInvalidMat = this.reg(
      new THREE.MeshBasicMaterial({ color: '#FF7A70', side: THREE.DoubleSide, depthTest: false, depthWrite: false })
    );

    // Single shared procedural rounded-rect / radial warm Contact AO shadow under grounded floor furniture
    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = 128;
    aoCanvas.height = 128;
    const aoCtx = aoCanvas.getContext('2d')!;
    const aoGrad = aoCtx.createRadialGradient(64, 64, 10, 64, 64, 62);
    aoGrad.addColorStop(0.0, 'rgba(26, 18, 12, 0.95)');
    aoGrad.addColorStop(0.55, 'rgba(26, 18, 12, 0.58)');
    aoGrad.addColorStop(0.82, 'rgba(26, 18, 12, 0.18)');
    aoGrad.addColorStop(1.0, 'rgba(26, 18, 12, 0.0)');
    aoCtx.fillStyle = aoGrad;
    aoCtx.fillRect(0, 0, 128, 128);
    // Soft inner rounded-rect bias so wide rectangular tables/stoves stay evenly grounded
    const rectGrad = aoCtx.createRadialGradient(64, 64, 24, 64, 64, 58);
    rectGrad.addColorStop(0.0, 'rgba(26, 18, 12, 0.55)');
    rectGrad.addColorStop(0.7, 'rgba(26, 18, 12, 0.25)');
    rectGrad.addColorStop(1.0, 'rgba(26, 18, 12, 0.0)');
    aoCtx.fillStyle = rectGrad;
    aoCtx.beginPath();
    aoCtx.roundRect(10, 10, 108, 108, 22);
    aoCtx.fill();

    const contactAoTex = this.reg(new THREE.CanvasTexture(aoCanvas));
    contactAoTex.colorSpace = THREE.SRGBColorSpace;
    this.contactAoGeo = this.reg(new THREE.PlaneGeometry(1, 1));
    this.contactAoMat = this.reg(
      new THREE.MeshBasicMaterial({
        map: contactAoTex,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );

    this.isConstructing = false;
  }

  setTableclothStyle(style: TableclothStyle): void {
    this.currentCloth = style;
  }

  updateGlow(lampFactor: number, elapsedSec: number): void {
    const f = 1 + Math.sin(elapsedSec * 6.0) * 0.14;
    this.lampBulbMat.emissiveIntensity = 1.25 + lampFactor * 1.45;
    this.lampShadeGreen.emissiveIntensity = 0.55 + lampFactor * 0.9;
    this.lampShadeAmber.emissiveIntensity = 0.95 + lampFactor * 1.25;
    this.stoveFlameMat.emissiveIntensity = 2.0 + 0.95 * f;
    this.ovenGlowMat.emissiveIntensity = 1.75 + 0.2 * f;
    this.aquariumMat.emissiveIntensity = 0.78 + Math.sin(elapsedSec * 2.4) * 0.14 + lampFactor * 0.25;

    // Gentle living water shimmer & ripple UV drift across all ponds & fountains!
    this.waterTexSet.map.offset.set(elapsedSec * 0.045, Math.sin(elapsedSec * 0.45) * 0.06);
    this.waterTexSet.bumpMap.offset.set(-elapsedSec * 0.032, elapsedSec * 0.028);
    this.waterTexSet.roughnessMap.offset.set(elapsedSec * 0.03, -elapsedSec * 0.02);
    this.waterSurfaceMat.emissiveIntensity = 0.18 + Math.sin(elapsedSec * 1.8) * 0.06 + lampFactor * 0.08;
  }

  /** Animate swimming 3D koi, tropical reef fish, water ripple rings, and rising bubbles */
  animateProps(root: THREE.Object3D, elapsedSec: number): void {
    root.traverse((obj) => {
      const anim = obj.userData?.animType as string | undefined;
      if (!anim) return;

      if (anim === 'koi_orbit') {
        const cx = (obj.userData.cx as number) ?? 0;
        const cz = (obj.userData.cz as number) ?? 0;
        const rx = (obj.userData.rx as number) ?? 0.3;
        const rz = (obj.userData.rz as number) ?? 0.26;
        const speed = (obj.userData.speed as number) ?? 0.55;
        const phase = (obj.userData.phase as number) ?? 0;
        const t = elapsedSec * speed + phase;
        const x = cx + Math.cos(t) * rx;
        const z = cz + Math.sin(t) * rz;
        const dx = -Math.sin(t) * rx;
        const dz = Math.cos(t) * rz;
        obj.position.x = x;
        obj.position.z = z;
        obj.rotation.y = Math.atan2(dx, dz) + Math.sin(elapsedSec * 5.2 + phase) * 0.08;
      } else if (anim === 'ripple_ring') {
        const phase = (obj.userData.phase as number) ?? 0;
        const maxScale = (obj.userData.maxScale as number) ?? 2.4;
        const cycle = (elapsedSec * 0.55 + phase) % 1;
        const s = 0.4 + cycle * maxScale;
        obj.scale.set(s, s, 1);
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (mat && 'opacity' in mat) {
          mat.opacity = Math.sin(cycle * Math.PI) * 0.48;
        }
      } else if (anim === 'aqua_fish') {
        const baseY = (obj.userData.baseY as number) ?? 1.15;
        const spanX = (obj.userData.spanX as number) ?? 0.45;
        const speed = (obj.userData.speed as number) ?? 0.7;
        const phase = (obj.userData.phase as number) ?? 0;
        const t = elapsedSec * speed + phase;
        const nx = Math.sin(t) * spanX;
        const dir = Math.cos(t) >= 0 ? 1 : -1;
        obj.position.x = nx;
        obj.position.y = baseY + Math.sin(elapsedSec * 2.1 + phase) * 0.045;
        obj.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (anim === 'aqua_bubble') {
        const minY = (obj.userData.minY as number) ?? 0.84;
        const maxY = (obj.userData.maxY as number) ?? 1.54;
        const phase = (obj.userData.phase as number) ?? 0;
        const cycle = (elapsedSec * 0.42 + phase) % 1;
        obj.position.y = minY + cycle * (maxY - minY);
      } else if (anim === 'fountain_drop') {
        const angle = (obj.userData.angle as number) ?? 0;
        const phase = (obj.userData.phase as number) ?? 0;
        const startY = (obj.userData.startY as number) ?? 1.62;
        const endY = (obj.userData.endY as number) ?? 0.34;
        const radius = (obj.userData.radius as number) ?? 0.56;
        const cycle = (elapsedSec * 1.15 + phase) % 1;
        const r = 0.08 + cycle * radius;
        const arcY = startY + Math.sin(cycle * Math.PI) * 0.22 - cycle * cycle * (startY - endY);
        obj.position.set(Math.cos(angle) * r, Math.max(endY, arcY), Math.sin(angle) * r);
      }
    });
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
        const isLux = item.type === 'table_luxury';
        const clothMat = isLux ? this.clothMats.burgundy : this.clothMats[this.currentCloth];
        const trimMat = isLux ? this.brassMat : this.mahoganyMat;

        // Tapered/turned dark-walnut pedestals with stepped cross-base feet & brass ferrules (or 4 legs for table_4)
        if (item.type === 'table_4') {
          for (const lx of [-(tw / 2 - 0.12), tw / 2 - 0.12]) {
            for (const lz of [-(td / 2 - 0.11), td / 2 - 0.11]) {
              const ferrule = new THREE.Mesh(this.cyl(0.028, 0.024, 0.07, 8), this.brassMat);
              ferrule.position.set(lx, 0.035, lz);
              const leg = new THREE.Mesh(this.cyl(0.038, 0.026, 0.56, 8), this.woodMat);
              leg.position.set(lx, 0.34, lz);
              leg.castShadow = true;
              inner.add(ferrule, leg);
            }
          }
        } else {
          const pedXs = item.type === 'table_6' ? [-0.78, 0.78] : isLux ? [-0.46, 0.46] : [0];
          for (const lx of pedXs) {
            const footX = new THREE.Mesh(this.box(0.42, 0.055, 0.09), this.woodMat);
            footX.position.set(lx, 0.028, 0);
            const footZ = new THREE.Mesh(this.box(0.09, 0.055, 0.42), this.woodMat);
            footZ.position.set(lx, 0.028, 0);
            const collar = new THREE.Mesh(this.cyl(0.085, 0.11, 0.07, 10), this.brassMat);
            collar.position.set(lx, 0.08, 0);
            const stem = new THREE.Mesh(this.cyl(0.062, 0.078, 0.48, 10), this.woodMat);
            stem.position.set(lx, 0.35, 0);
            stem.castShadow = true;
            const upperRing = new THREE.Mesh(this.cyl(0.09, 0.07, 0.05, 10), this.brassMat);
            upperRing.position.set(lx, 0.58, 0);
            inner.add(footX, footZ, collar, stem, upperRing);
          }
        }

        // Warm hardwood frame & molded apron underside
        const apron = new THREE.Mesh(this.box(tw - 0.06, 0.08, td - 0.06), trimMat);
        apron.position.y = 0.62;
        apron.castShadow = true;
        // Layered tabletop + draped linen tablecloth with subtle folded corner skirt overhangs
        const woodSlab = new THREE.Mesh(this.box(tw, 0.05, td), this.mahoganyMat);
        woodSlab.position.y = 0.685;
        const clothTop = new THREE.Mesh(this.box(tw + 0.02, 0.042, td + 0.02), clothMat);
        clothTop.position.y = 0.728;
        clothTop.castShadow = true;
        clothTop.receiveShadow = true;
        const clothSkirt = new THREE.Mesh(this.box(tw + 0.015, 0.16, td + 0.015), clothMat);
        clothSkirt.position.y = 0.635;
        clothSkirt.castShadow = true;
        inner.add(apron, woodSlab, clothTop, clothSkirt);

        // 4 subtle folded tablecloth corner overhang pleats
        for (const cx of [-(tw / 2 + 0.005), tw / 2 + 0.005]) {
          for (const cz of [-(td / 2 + 0.005), td / 2 + 0.005]) {
            const pleat = new THREE.Mesh(this.box(0.055, 0.21, 0.055), clothMat);
            pleat.position.set(cx, 0.61, cz);
            pleat.rotation.y = Math.PI / 4;
            inner.add(pleat);
          }
        }
        if (isLux) {
          const goldRunner = new THREE.Mesh(this.box(tw - 0.14, 0.012, 0.22), this.brassMat);
          goldRunner.position.y = 0.752;
          inner.add(goldRunner);
        }

        // Refined warm-glow banker/brass table lamp + tiny salt/pepper cruet & ceramic bud vase
        this.addTableLamp(
          inner,
          0,
          0.75,
          0,
          isLux || item.type === 'table_2' ? this.lampShadeAmber : this.lampShadeGreen
        );
        const cruetTray = new THREE.Mesh(this.cyl(0.055, 0.058, 0.012, 8), this.brassMat);
        cruetTray.position.set(item.type === 'table_2' ? 0.22 : 0.3, 0.756, -0.06);
        const saltShaker = new THREE.Mesh(this.cyl(0.014, 0.016, 0.052, 8), this.porcelainMat);
        saltShaker.position.set(item.type === 'table_2' ? 0.2 : 0.28, 0.785, -0.06);
        const pepperShaker = new THREE.Mesh(this.cyl(0.014, 0.016, 0.052, 8), this.mahoganyMat);
        pepperShaker.position.set(item.type === 'table_2' ? 0.24 : 0.32, 0.785, -0.06);
        inner.add(cruetTray, saltShaker, pepperShaker);

        if (item.type !== 'table_2') {
          const vase = new THREE.Mesh(this.cyl(0.018, 0.032, 0.09, 8), this.porcelainMat);
          vase.position.set(-0.32, 0.795, 0.04);
          const bud = new THREE.Mesh(this.sph(0.026, 8, 6), this.enamelRedMat);
          bud.position.set(-0.32, 0.855, 0.04);
          inner.add(vase, bud);
        }

        // Chairs & per-seat porcelain/cutlery/goblet place settings positioned in world-aligned seat coordinates
        const seats = getSeatWorldPositions(item);
        for (const s of seats) {
          const ch = this.buildChair(isLux ? this.clothMats.burgundy : this.leatherMat);
          ch.position.set(s.chairX - c.x, 0, s.chairZ - c.z);
          ch.rotation.y = Math.atan2(s.faceX, s.faceZ);
          g.add(ch);
          // Crisp place setting on tabletop edge in front of each chair
          const px = s.x - c.x + s.faceX * 0.36;
          const pz = s.z - c.z + s.faceZ * 0.36;
          this.addPlaceSetting(g, px, 0.752, pz, s.faceX, s.faceZ, isLux);
        }

        // Dirty table plate stack indicator
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06, 10), this.dirtyBadgeMat);
          dirty.position.set(0.28, 0.78, 0.12);
          g.add(dirty);
        }
        break;
      }

      case 'table_marble_2': {
        // Parisian Carrara marble café table with turned brass pedestal, walnut apron, place settings & hurricane candle lamp
        const footStep = new THREE.Mesh(this.cyl(0.22, 0.27, 0.045, 12), this.castIronMat);
        footStep.position.y = 0.023;
        const base = new THREE.Mesh(this.cyl(0.13, 0.21, 0.065, 12), this.brassMat);
        base.position.y = 0.075;
        const pole = new THREE.Mesh(this.cyl(0.042, 0.055, 0.56, 10), this.brassMat);
        pole.position.y = 0.38;
        pole.castShadow = true;
        const knop = new THREE.Mesh(this.sph(0.062, 10, 8), this.brassMat);
        knop.scale.set(1, 0.72, 1);
        knop.position.y = 0.36;
        const subApron = new THREE.Mesh(this.cyl(0.39, 0.36, 0.045, 14), this.mahoganyMat);
        subApron.position.y = 0.675;
        const rim = new THREE.Mesh(this.cyl(0.465, 0.465, 0.042, 16), this.brassMat);
        rim.position.y = 0.715;
        const marbleTop = new THREE.Mesh(this.cyl(0.44, 0.44, 0.046, 16), this.marbleMat);
        marbleTop.position.y = 0.735;
        marbleTop.castShadow = true;
        marbleTop.receiveShadow = true;
        // Hurricane glass brass candle lantern in center
        const cBase = new THREE.Mesh(this.cyl(0.052, 0.062, 0.026, 10), this.brassMat);
        cBase.position.y = 0.77;
        const candle = new THREE.Mesh(this.cyl(0.024, 0.026, 0.085, 8), this.porcelainMat);
        candle.position.y = 0.82;
        const flame = new THREE.Mesh(this.sph(0.02, 8, 6), this.lampBulbMat);
        flame.scale.set(0.75, 1.35, 0.75);
        flame.position.y = 0.875;
        const hurricane = new THREE.Mesh(this.cyl(0.048, 0.044, 0.145, 10), this.glassMat);
        hurricane.position.y = 0.855;
        inner.add(footStep, base, pole, knop, subApron, rim, marbleTop, cBase, candle, flame, hurricane);

        for (const s of getSeatWorldPositions(item)) {
          const ch = this.buildChair(this.leatherMat);
          ch.position.set(s.chairX - c.x, 0, s.chairZ - c.z);
          ch.rotation.y = Math.atan2(s.faceX, s.faceZ);
          g.add(ch);
          const px = s.x - c.x + s.faceX * 0.36;
          const pz = s.z - c.z + s.faceZ * 0.36;
          this.addPlaceSetting(g, px, 0.762, pz, s.faceX, s.faceZ, false);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06, 10), this.dirtyBadgeMat);
          dirty.position.set(0.22, 0.79, 0.1);
          g.add(dirty);
        }
        break;
      }

      case 'table_booth_4': {
        // Parisian tufted burgundy velvet booth table (preserving exact Phase 6A seat pocket: slab d-0.34, bench ±0.56, back ±0.75)
        for (const lx of [-0.46, 0.46]) {
          const foot = new THREE.Mesh(this.box(0.24, 0.05, 0.36), this.castIronMat);
          foot.position.set(lx, 0.025, 0);
          const leg = new THREE.Mesh(this.cyl(0.058, 0.07, 0.56, 10), this.brassMat);
          leg.position.set(lx, 0.32, 0);
          leg.castShadow = true;
          inner.add(foot, leg);
        }
        const subFrame = new THREE.Mesh(this.box(w - 0.24, 0.06, d - 0.42), this.woodMat);
        subFrame.position.y = 0.59;
        const slab = new THREE.Mesh(this.box(w - 0.16, 0.085, d - 0.34), this.mahoganyMat);
        slab.position.y = 0.65;
        slab.castShadow = true;
        slab.receiveShadow = true;
        const brassEdge = new THREE.Mesh(this.box(w - 0.12, 0.036, d - 0.3), this.brassMat);
        brassEdge.position.y = 0.635;
        inner.add(subFrame, slab, brassEdge);

        // Warm Art-Deco brass globe table lamp centerpiece
        this.addTableLamp(inner, 0, 0.695, 0, this.lampShadeAmber);

        // Plush channel-tufted booth benches on front & back aligned with ±0.56 seat anchor
        for (const bz of [-0.56, 0.56]) {
          const dirSign = bz > 0 ? 1 : -1;
          // Recessed dark walnut kickplate plinth under bench
          const benchBase = new THREE.Mesh(this.box(w - 0.18, 0.24, 0.3), this.woodMat);
          benchBase.position.set(0, 0.12, bz);
          const kickBrass = new THREE.Mesh(this.box(w - 0.16, 0.035, 0.32), this.brassMat);
          kickBrass.position.set(0, 0.02, bz);
          const benchSeat = new THREE.Mesh(this.box(w - 0.14, 0.16, 0.34), this.leatherMat);
          benchSeat.position.set(0, 0.33, bz);
          benchSeat.castShadow = true;
          benchSeat.receiveShadow = true;
          // Framed mahogany side end-panels on both ends of booth
          for (const ex of [-(w / 2 - 0.08), w / 2 - 0.08]) {
            const sidePanel = new THREE.Mesh(this.box(0.06, 0.72, 0.42), this.mahoganyMat);
            sidePanel.position.set(ex, 0.36, bz + dirSign * 0.04);
            sidePanel.castShadow = true;
            inner.add(sidePanel);
          }
          // Channel-tufted vertical backrest bolsters (4 ribbed cushions + top mahogany rail)
          const benchBackFrame = new THREE.Mesh(this.box(w - 0.14, 0.46, 0.07), this.mahoganyMat);
          benchBackFrame.position.set(0, 0.56, bz + dirSign * 0.205);
          benchBackFrame.castShadow = true;
          for (let bi = 0; bi < 4; bi++) {
            const bx = -0.63 + bi * 0.42;
            const channel = new THREE.Mesh(this.box(0.38, 0.4, 0.075), this.leatherMat);
            channel.position.set(bx, 0.56, bz + dirSign * 0.165);
            inner.add(channel);
          }
          const crestTrim = new THREE.Mesh(this.box(w - 0.12, 0.04, 0.12), this.brassMat);
          crestTrim.position.set(0, 0.79, bz + dirSign * 0.19);
          inner.add(benchBase, kickBrass, benchSeat, benchBackFrame, crestTrim);
        }

        for (const s of getSeatWorldPositions(item)) {
          const px = s.x - c.x + s.faceX * 0.34;
          const pz = s.z - c.z + s.faceZ * 0.34;
          this.addPlaceSetting(g, px, 0.696, pz, s.faceX, s.faceZ, true);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06, 10), this.dirtyBadgeMat);
          dirty.position.set(0.32, 0.73, 0.1);
          g.add(dirty);
        }
        break;
      }

      case 'table_tatami_4': {
        // Authentic Kyoto woven tatami platform + carved dark lacquer chabudai + kyusu tea service + plump tufted zabuton cushions!
        const tatamiMat = this.mat(
          'tatami_weave',
          () => new THREE.MeshStandardMaterial({ color: '#BFB37C', roughness: 0.86, metalness: 0.02 })
        );
        const heriMat = this.mat(
          'tatami_heri_border',
          () => new THREE.MeshStandardMaterial({ color: '#2B3B33', roughness: 0.84, metalness: 0.02 })
        );
        const ceramicTeaMat = this.mat(
          'kyoto_ceramic_tea',
          () => new THREE.MeshStandardMaterial({ color: '#333B3A', roughness: 0.32, metalness: 0.14 })
        );
        const matchaTeaMat = this.mat(
          'kyoto_matcha',
          () => new THREE.MeshStandardMaterial({ color: '#5D8C46', roughness: 0.25 })
        );

        const border = new THREE.Mesh(this.box(w - 0.02, 0.12, d - 0.02), this.woodMat);
        border.position.y = 0.06;
        border.castShadow = true;
        border.receiveShadow = true;
        const platform = new THREE.Mesh(this.box(w - 0.12, 0.138, d - 0.12), tatamiMat);
        platform.position.y = 0.072;
        platform.receiveShadow = true;
        // Authentic dark woven tatami heri center seam & perimeter strips
        const heriSeam = new THREE.Mesh(this.box(0.055, 0.008, d - 0.12), heriMat);
        heriSeam.position.y = 0.144;
        inner.add(border, platform, heriSeam);
        for (const hz of [-(d / 2 - 0.08), d / 2 - 0.08]) {
          const strip = new THREE.Mesh(this.box(w - 0.12, 0.008, 0.05), heriMat);
          strip.position.set(0, 0.144, hz);
          inner.add(strip);
        }

        // Low dark lacquer chabudai table with carved recessed apron, chamfered legs & brass corner brackets
        const lowTable = new THREE.Mesh(this.box(1.14, 0.065, 0.88), this.mahoganyMat);
        lowTable.position.y = 0.455;
        lowTable.castShadow = true;
        lowTable.receiveShadow = true;
        const tableTrim = new THREE.Mesh(this.box(1.06, 0.055, 0.8), this.woodMat);
        tableTrim.position.y = 0.4;
        const tableInlay = new THREE.Mesh(this.box(1.02, 0.008, 0.76), this.hinokiMat);
        tableInlay.position.y = 0.49;
        inner.add(lowTable, tableTrim, tableInlay);

        for (const lx of [-0.47, 0.47]) {
          for (const lz of [-0.35, 0.35]) {
            const tl = new THREE.Mesh(this.box(0.072, 0.29, 0.072), this.mahoganyMat);
            tl.position.set(lx, 0.285, lz);
            tl.castShadow = true;
            const footCap = new THREE.Mesh(this.box(0.082, 0.032, 0.082), this.brassMat);
            footCap.position.set(lx, 0.155, lz);
            inner.add(tl, footCap);
          }
        }

        // Bamboo coaster tray + sculpted Kyoto ceramic kyusu teapot (spout, bamboo handle, lid knob) + 4 ceramic teacups
        const teaTray = new THREE.Mesh(this.box(0.46, 0.018, 0.32), this.bambooMat);
        teaTray.position.set(0, 0.502, 0);
        const potBody = new THREE.Mesh(this.sph(0.075, 10, 8), ceramicTeaMat);
        potBody.scale.set(1.08, 0.76, 1.08);
        potBody.position.set(-0.06, 0.555, 0);
        const potLid = new THREE.Mesh(this.cyl(0.044, 0.048, 0.014, 10), ceramicTeaMat);
        potLid.position.set(-0.06, 0.608, 0);
        const potKnob = new THREE.Mesh(this.sph(0.014, 6, 6), this.brassMat);
        potKnob.position.set(-0.06, 0.624, 0);
        const potSpout = new THREE.Mesh(this.cyl(0.012, 0.02, 0.075, 8), ceramicTeaMat);
        potSpout.rotation.z = -0.78;
        potSpout.position.set(0.02, 0.575, 0);
        const potHandle = new THREE.Mesh(this.cyl(0.011, 0.011, 0.095, 8), this.bambooMat);
        potHandle.rotation.z = Math.PI / 2 - 0.18;
        potHandle.position.set(-0.155, 0.568, 0);
        inner.add(teaTray, potBody, potLid, potKnob, potSpout, potHandle);

        for (const [tx, tz] of [
          [0.11, -0.07],
          [0.11, 0.07],
          [-0.16, 0.09],
          [0.18, 0.0],
        ]) {
          const cup = new THREE.Mesh(this.cyl(0.026, 0.02, 0.042, 8), ceramicTeaMat);
          cup.position.set(tx, 0.532, tz);
          const tea = new THREE.Mesh(this.cyl(0.021, 0.021, 0.008, 8), matchaTeaMat);
          tea.position.set(tx, 0.55, tz);
          inner.add(cup, tea);
        }

        // 4 Plump layered crimson brocade zabuton floor cushions with gold woven trim border & center tuft button (synced across all rotations!)
        for (const s of getSeatWorldPositions(item)) {
          const zx = s.chairX - c.x;
          const zz = s.chairZ - c.z;
          const zabTrim = new THREE.Mesh(this.box(0.45, 0.055, 0.45), this.brassMat);
          zabTrim.position.set(zx, 0.168, zz);
          const zabLower = new THREE.Mesh(this.box(0.43, 0.075, 0.43), this.clothMats.burgundy);
          zabLower.position.set(zx, 0.182, zz);
          zabLower.castShadow = true;
          zabLower.receiveShadow = true;
          const zabCrown = new THREE.Mesh(this.box(0.36, 0.036, 0.36), this.clothMats.burgundy);
          zabCrown.position.set(zx, 0.222, zz);
          const zabTuft = new THREE.Mesh(this.cyl(0.026, 0.026, 0.016, 8), this.brassMat);
          zabTuft.position.set(zx, 0.242, zz);
          g.add(zabTrim, zabLower, zabCrown, zabTuft);

          // Tiny bamboo chopstick rest & soy saucer on chabudai edge in front of each guest
          const sx = s.x - c.x + s.faceX * 0.42;
          const sz = s.z - c.z + s.faceZ * 0.42;
          const saucer = new THREE.Mesh(this.cyl(0.044, 0.038, 0.012, 8), this.porcelainMat);
          saucer.position.set(sx, 0.496, sz);
          const chopsticks = new THREE.Mesh(this.box(s.faceZ !== 0 ? 0.11 : 0.018, 0.008, s.faceZ !== 0 ? 0.018 : 0.11), this.bambooMat);
          chopsticks.position.set(sx - s.faceX * 0.07, 0.496, sz - s.faceZ * 0.07);
          g.add(saucer, chopsticks);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06, 10), this.dirtyBadgeMat);
          dirty.position.set(0.28, 0.54, 0.12);
          g.add(dirty);
        }
        break;
      }

      case 'table_teppan_4': {
        // High-Craft Hinoki Slatted Teppanyaki Live-Grill Counter + Swivel Chrome Bar Stools (preserving Phase 6A d-0.18 counter & ±0.74 stool clearance!)
        const kickplate = new THREE.Mesh(this.box(w - 0.16, 0.1, d - 0.26), this.castIronMat);
        kickplate.position.y = 0.05;
        const counter = new THREE.Mesh(this.box(w - 0.08, 0.74, d - 0.18), this.mahoganyMat);
        counter.position.y = 0.47;
        counter.castShadow = true;
        counter.receiveShadow = true;
        inner.add(kickplate, counter);

        // Vertical slatted Hinoki wood paneling along both guest faces (+Z & -Z)
        for (const fz of [-(d - 0.16) / 2, (d - 0.16) / 2]) {
          for (let sx = -0.82; sx <= 0.82; sx += 0.136) {
            const slat = new THREE.Mesh(this.box(0.056, 0.7, 0.022), this.hinokiMat);
            slat.position.set(sx, 0.47, fz);
            inner.add(slat);
          }
          // Brass lower footrest bar integrated neatly along counter base
          const rail = new THREE.Mesh(this.cyl(0.015, 0.015, w - 0.24, 8), this.brassMat);
          rail.rotation.z = Math.PI / 2;
          rail.position.set(0, 0.16, fz + (fz > 0 ? 0.025 : -0.025));
          inner.add(rail);
        }

        // Thick beveled pale Hinoki counter surround slab + brass corner inlays
        const rim = new THREE.Mesh(this.box(w - 0.02, 0.075, d - 0.12), this.hinokiMat);
        rim.position.y = 0.875;
        rim.castShadow = true;
        rim.receiveShadow = true;
        const rimTrim = new THREE.Mesh(this.box(w - 0.01, 0.02, d - 0.11), this.brassMat);
        rimTrim.position.y = 0.84;
        inner.add(rim, rimTrim);

        // Recessed brushed-steel teppan griddle well + stainless grease trough + rear exhaust vent lip + glowing ember strip
        const grillWell = new THREE.Mesh(this.box(w - 0.36, 0.035, d - 0.34), this.darkSteelMat);
        grillWell.position.y = 0.912;
        const griddle = new THREE.Mesh(this.box(w - 0.42, 0.04, d - 0.4), this.steelMat);
        griddle.position.y = 0.928;
        const exhaustLip = new THREE.Mesh(this.box(w - 0.44, 0.055, 0.055), this.chromeMat);
        exhaustLip.position.set(0, 0.955, -(d / 2 - 0.24));
        const flameStrip = new THREE.Mesh(this.box(w - 0.82, 0.028, 0.1), this.stoveFlameMat);
        flameStrip.position.set(0, 0.954, 0.02);
        // Sizzling garlic butter pat & steel teppan spatula resting on griddle edge
        const spatulaBlade = new THREE.Mesh(this.box(0.08, 0.008, 0.12), this.chromeMat);
        spatulaBlade.position.set(0.56, 0.954, 0.06);
        spatulaBlade.rotation.y = 0.3;
        const spatulaGrip = new THREE.Mesh(this.box(0.026, 0.018, 0.085), this.castIronMat);
        spatulaGrip.position.set(0.59, 0.958, 0.15);
        spatulaGrip.rotation.y = 0.3;
        inner.add(grillWell, griddle, exhaustLip, flameStrip, spatulaBlade, spatulaGrip);

        // Side condiment soy/oil bottles & ceramic sake carafe on left counter ledge
        const soyBottle = new THREE.Mesh(this.cyl(0.022, 0.028, 0.12, 8), this.castIronMat);
        soyBottle.position.set(-0.84, 0.97, -0.14);
        const soyCap = new THREE.Mesh(this.cyl(0.016, 0.018, 0.024, 8), this.enamelRedMat);
        soyCap.position.set(-0.84, 1.04, -0.14);
        const oilBottle = new THREE.Mesh(this.cyl(0.02, 0.026, 0.135, 8), this.butterGoldMat);
        oilBottle.position.set(-0.84, 0.978, 0.02);
        const sakePot = new THREE.Mesh(this.cyl(0.018, 0.042, 0.13, 8), this.porcelainMat);
        sakePot.position.set(0.84, 0.975, -0.12);
        const sakeCup = new THREE.Mesh(this.cyl(0.022, 0.018, 0.036, 8), this.porcelainMat);
        sakeCup.position.set(0.84, 0.93, 0.04);
        inner.add(soyBottle, soyCap, oilBottle, sakePot, sakeCup);

        // 4 Chrome swivel bar stools with circular footrest rings & tufted leather cushions cleanly outside counter
        for (const s of getSeatWorldPositions(item)) {
          const stool = this.buildBarStool();
          stool.position.set(s.chairX - c.x, 0, s.chairZ - c.z);
          g.add(stool);
        }
        break;
      }

      case 'table_royal_6': {
        // Grand gilded Versailles 6-seat banquet table with fluted pedestals, bullion-trimmed velvet drape, twin 3-arm candelabras & 6 royal settings!
        for (const lx of [-0.92, 0, 0.92]) {
          const basePlate = new THREE.Mesh(this.cyl(0.18, 0.22, 0.05, 10), this.brassMat);
          basePlate.position.set(lx, 0.025, 0);
          const ped = new THREE.Mesh(this.cyl(0.095, 0.135, 0.56, 10), this.brassMat);
          ped.position.set(lx, 0.32, 0);
          ped.castShadow = true;
          const collar = new THREE.Mesh(this.cyl(0.125, 0.11, 0.05, 10), this.mahoganyMat);
          collar.position.set(lx, 0.56, 0);
          inner.add(basePlate, ped, collar);
        }
        const cloth = new THREE.Mesh(this.box(w - 0.12, 0.26, d - 0.14), this.clothMats.burgundy);
        cloth.position.y = 0.64;
        cloth.castShadow = true;
        cloth.receiveShadow = true;
        const bullionHem = new THREE.Mesh(this.box(w - 0.1, 0.032, d - 0.12), this.brassMat);
        bullionHem.position.y = 0.515;
        const runner = new THREE.Mesh(this.box(w - 0.26, 0.018, 0.28), this.brassMat);
        runner.position.y = 0.778;
        inner.add(cloth, bullionHem, runner);

        // Twin 3-arm gilded Versaillaise candelabras with wax tapers & glowing flame tips
        for (const cx of [-0.66, 0.66]) {
          const cFoot = new THREE.Mesh(this.cyl(0.06, 0.09, 0.04, 10), this.brassMat);
          cFoot.position.set(cx, 0.805, 0);
          const stem = new THREE.Mesh(this.cyl(0.024, 0.04, 0.24, 8), this.brassMat);
          stem.position.set(cx, 0.94, 0);
          const armBar = new THREE.Mesh(this.box(0.24, 0.022, 0.024), this.brassMat);
          armBar.position.set(cx, 1.0, 0);
          inner.add(cFoot, stem, armBar);
          for (const ox of [-0.11, 0, 0.11]) {
            const cy = ox === 0 ? 1.08 : 1.04;
            const cup = new THREE.Mesh(this.cyl(0.03, 0.018, 0.02, 8), this.brassMat);
            cup.position.set(cx + ox, cy - 0.02, 0);
            const taper = new THREE.Mesh(this.cyl(0.012, 0.014, 0.085, 8), this.porcelainMat);
            taper.position.set(cx + ox, cy + 0.03, 0);
            const glow = new THREE.Mesh(this.sph(0.028, 8, 6), this.lampBulbMat);
            glow.scale.set(0.75, 1.4, 0.75);
            glow.position.set(cx + ox, cy + 0.09, 0);
            inner.add(cup, taper, glow);
          }
        }
        for (const s of getSeatWorldPositions(item)) {
          const ch = this.buildChair(this.clothMats.burgundy);
          ch.position.set(s.chairX - c.x, 0, s.chairZ - c.z);
          ch.rotation.y = Math.atan2(s.faceX, s.faceZ);
          g.add(ch);
          const px = s.x - c.x + s.faceX * 0.36;
          const pz = s.z - c.z + s.faceZ * 0.36;
          this.addPlaceSetting(g, px, 0.778, pz, s.faceX, s.faceZ, true);
        }
        if (item.isDirty) {
          const dirty = new THREE.Mesh(this.cyl(0.14, 0.12, 0.06, 10), this.dirtyBadgeMat);
          dirty.position.set(0.32, 0.82, 0.12);
          g.add(dirty);
        }
        break;
      }

      case 'register': {
        const darkRecessMat = this.reg(new THREE.MeshStandardMaterial({ color: '#261712', roughness: 0.78 }));
        const darkSlateMat = this.reg(new THREE.MeshStandardMaterial({ color: '#23262E', roughness: 0.36, metalness: 0.45 }));
        const paperMat = this.reg(new THREE.MeshStandardMaterial({ color: '#F9F4E8', roughness: 0.9 }));
        const nfcLedMat = this.reg(
          new THREE.MeshStandardMaterial({ color: '#58E68C', emissive: '#35D970', emissiveIntensity: 1.6 })
        );

        // Recessed brass toe-kick plinth
        const plinth = new THREE.Mesh(this.box(w - 0.14, 0.08, d - 0.24), this.brassMat);
        plinth.position.set(0, 0.04, 0.02);
        inner.add(plinth);

        // Main mahogany reception counter body (customer faces +Z, staff stands behind at -Z)
        const counter = new THREE.Mesh(this.box(w - 0.1, 0.82, d - 0.22), this.mahoganyMat);
        counter.position.set(0, 0.48, 0.02);
        counter.castShadow = true;
        counter.receiveShadow = true;
        inner.add(counter);

        // Three framed wainscoting molding panels on customer front (+Z) with brass trim
        const frontZ = (d - 0.22) / 2 + 0.025;
        for (const px of [-0.56, 0, 0.56]) {
          const trimFrame = new THREE.Mesh(this.box(0.46, 0.56, 0.02), this.brassMat);
          trimFrame.position.set(px, 0.5, frontZ);
          inner.add(trimFrame);
          const insetPanel = new THREE.Mesh(this.box(0.4, 0.5, 0.026), this.woodMat);
          insetPanel.position.set(px, 0.5, frontZ + 0.004);
          inner.add(insetPanel);
        }

        // Classic brass customer footrail along +Z
        const footrail = new THREE.Mesh(this.cyl(0.02, 0.02, w - 0.34), this.brassMat);
        footrail.rotation.z = Math.PI / 2;
        footrail.position.set(0, 0.14, frontZ + 0.08);
        inner.add(footrail);
        for (const bx of [-0.62, 0.62]) {
          const bracket = new THREE.Mesh(this.box(0.03, 0.03, 0.09), this.brassMat);
          bracket.position.set(bx, 0.14, frontZ + 0.04);
          inner.add(bracket);
        }

        // Staff-side recessed under-counter shelf cavity (-Z) so staff stand naturally behind desk
        const backCavity = new THREE.Mesh(this.box(w - 0.36, 0.56, 0.08), darkRecessMat);
        backCavity.position.set(0, 0.44, -(d - 0.22) / 2 + 0.04);
        inner.add(backCavity);

        // Polished Carrara marble countertop slab with brass edge molding
        const marbleTop = new THREE.Mesh(this.box(w - 0.04, 0.065, d - 0.12), this.marbleMat);
        marbleTop.position.set(0, 0.915, 0.02);
        marbleTop.castShadow = true;
        marbleTop.receiveShadow = true;
        inner.add(marbleTop);

        const edgeBead = new THREE.Mesh(this.box(w - 0.02, 0.02, d - 0.1), this.brassMat);
        edgeBead.position.set(0, 0.88, 0.02);
        inner.add(edgeBead);

        // Raised customer transaction ledge along front (+Z)
        const guestLedge = new THREE.Mesh(this.box(w - 0.16, 0.055, 0.22), this.mahoganyMat);
        guestLedge.position.set(0, 0.975, 0.26);
        guestLedge.castShadow = true;
        inner.add(guestLedge);
        const guestLedgeTop = new THREE.Mesh(this.box(w - 0.14, 0.018, 0.23), this.marbleMat);
        guestLedgeTop.position.set(0, 1.01, 0.26);
        inner.add(guestLedgeTop);

        // === Vintage-Modern Brass & Walnut POS Terminal (waiter operates from -Z) ===
        const cashDrawer = new THREE.Mesh(this.box(0.5, 0.11, 0.36), darkSlateMat);
        cashDrawer.position.set(-0.34, 1.0, -0.06);
        cashDrawer.castShadow = true;
        inner.add(cashDrawer);
        const drawerTrim = new THREE.Mesh(this.box(0.46, 0.075, 0.02), this.brassMat);
        drawerTrim.position.set(-0.34, 1.0, -0.245); // faces waiter (-Z)
        inner.add(drawerTrim);

        // Swivel brass monitor neck + tilted touchscreen POS display facing waiter (-Z)
        const standPost = new THREE.Mesh(this.cyl(0.032, 0.044, 0.18), this.brassMat);
        standPost.position.set(-0.34, 1.13, -0.06);
        inner.add(standPost);

        const posHead = new THREE.Group();
        posHead.position.set(-0.34, 1.27, -0.06);
        posHead.rotation.x = 0.28; // tilted up nicely for waiter behind desk
        const bezel = new THREE.Mesh(this.box(0.44, 0.29, 0.045), darkSlateMat);
        bezel.castShadow = true;
        posHead.add(bezel);
        const brassRim = new THREE.Mesh(this.box(0.46, 0.31, 0.032), this.brassMat);
        posHead.add(brassRim);
        // Staff touchscreen face (-Z)
        const staffScreen = new THREE.Mesh(this.reg(new THREE.PlaneGeometry(0.39, 0.24)), this.posScreenMat);
        staffScreen.position.set(0, 0, -0.024);
        staffScreen.rotation.y = Math.PI;
        posHead.add(staffScreen);
        // Customer-facing sleek emblem & price readout (+Z)
        const custReadout = new THREE.Mesh(this.reg(new THREE.PlaneGeometry(0.28, 0.1)), this.posScreenMat);
        custReadout.position.set(0, 0.03, 0.024);
        posHead.add(custReadout);
        inner.add(posHead);

        // Compact receipt printer + crisp white paper strip
        const printer = new THREE.Mesh(this.box(0.16, 0.12, 0.18), darkSlateMat);
        printer.position.set(-0.7, 1.005, -0.08);
        printer.castShadow = true;
        inner.add(printer);
        const receipt = new THREE.Mesh(this.box(0.085, 0.08, 0.012), paperMat);
        receipt.position.set(-0.7, 1.09, -0.08);
        receipt.rotation.x = -0.22;
        inner.add(receipt);

        // Contactless NFC card reader facing customer (+Z) on guest ledge
        const cardBase = new THREE.Mesh(this.box(0.14, 0.09, 0.16), darkSlateMat);
        cardBase.position.set(0.06, 1.055, 0.24);
        cardBase.rotation.x = -0.35;
        cardBase.castShadow = true;
        inner.add(cardBase);
        const cardLed = new THREE.Mesh(this.box(0.08, 0.016, 0.018), nfcLedMat);
        cardLed.position.set(0.06, 1.095, 0.28);
        inner.add(cardLed);

        // Polished brass reception service bell on customer ledge
        const bellBase = new THREE.Mesh(this.cyl(0.062, 0.072, 0.02), darkSlateMat);
        bellBase.position.set(0.32, 1.028, 0.25);
        inner.add(bellBase);
        const bellDome = new THREE.Mesh(
          this.reg(new THREE.SphereGeometry(0.056, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
          this.brassMat
        );
        bellDome.position.set(0.32, 1.036, 0.25);
        inner.add(bellDome);
        const bellBtn = new THREE.Mesh(this.cyl(0.014, 0.014, 0.022), this.brassMat);
        bellBtn.position.set(0.32, 1.095, 0.25);
        inner.add(bellBtn);

        // Open leather-bound reservation ledger + cream pages
        const ledgerCover = new THREE.Mesh(this.box(0.42, 0.028, 0.28), this.leatherMat);
        ledgerCover.position.set(0.46, 0.962, -0.06);
        ledgerCover.rotation.y = -0.08;
        inner.add(ledgerCover);
        const pages = new THREE.Mesh(this.box(0.38, 0.022, 0.24), paperMat);
        pages.position.set(0.46, 0.98, -0.06);
        pages.rotation.y = -0.08;
        inner.add(pages);

        // Warm emerald-glass banker's reception lamp on right corner
        const lampBase = new THREE.Mesh(this.cyl(0.07, 0.09, 0.035), this.brassMat);
        lampBase.position.set(0.76, 0.965, -0.1);
        inner.add(lampBase);
        const lampStem = new THREE.Mesh(this.cyl(0.014, 0.016, 0.28), this.brassMat);
        lampStem.position.set(0.76, 1.11, -0.1);
        inner.add(lampStem);
        const bankerShade = new THREE.Mesh(this.cyl(0.055, 0.06, 0.2), this.lampShadeGreen);
        bankerShade.rotation.z = Math.PI / 2;
        bankerShade.position.set(0.73, 1.25, -0.08);
        inner.add(bankerShade);
        break;
      }

      case 'kitchen_stove': {
        // Commercial French Michelin Range (La Cornue / Vulcan style) + Connected Sloped Canopy Hood (+Z front)
        // 4 heavy adjustable stainless tubular legs with black rubber leveling feet
        for (const [lx, lz] of [
          [-w / 2 + 0.14, -d / 2 + 0.14],
          [w / 2 - 0.14, -d / 2 + 0.14],
          [-w / 2 + 0.14, d / 2 - 0.14],
          [w / 2 - 0.14, d / 2 - 0.14],
        ]) {
          const foot = new THREE.Mesh(this.cyl(0.048, 0.052, 0.03), this.castIronMat);
          foot.position.set(lx, 0.015, lz);
          const leg = new THREE.Mesh(this.cyl(0.036, 0.036, 0.12), this.chromeMat);
          leg.position.set(lx, 0.08, lz);
          inner.add(foot, leg);
        }

        // Main lower range chassis (brushed steel + dark enamel side accents)
        const chassis = new THREE.Mesh(this.box(w - 0.08, 0.72, d - 0.1), this.steelMat);
        chassis.position.y = 0.49;
        chassis.castShadow = true;
        chassis.receiveShadow = true;
        inner.add(chassis);
        for (const sx of [-(w / 2 - 0.035), w / 2 - 0.035]) {
          const sideTrim = new THREE.Mesh(this.box(0.024, 0.66, d - 0.16), this.darkSteelMat);
          sideTrim.position.set(sx, 0.49, 0);
          inner.add(sideTrim);
        }

        // Twin under-range stainless oven doors on front (+Z) with dark seam & horizontal chrome grab handles
        for (const dx of [-0.46, 0.46]) {
          const doorBezel = new THREE.Mesh(this.box(0.84, 0.44, 0.03), this.darkSteelMat);
          doorBezel.position.set(dx, 0.39, d / 2 - 0.045);
          const doorFace = new THREE.Mesh(this.box(0.76, 0.37, 0.03), this.steelMat);
          doorFace.position.set(dx, 0.39, d / 2 - 0.032);
          const doorHandle = new THREE.Mesh(this.cyl(0.015, 0.015, 0.56), this.chromeMat);
          doorHandle.rotation.z = Math.PI / 2;
          doorHandle.position.set(dx, 0.53, d / 2 + 0.015);
          for (const hx of [-0.24, 0.24]) {
            const post = new THREE.Mesh(this.box(0.024, 0.024, 0.048), this.brassMat);
            post.position.set(dx + hx, 0.53, d / 2 - 0.008);
            inner.add(post);
          }
          inner.add(doorBezel, doorFace, doorHandle);
        }

        // Dark bullnose control fascia along top front (+Z) with 6 brass-rimmed rotary burner dials + towel rail
        const fascia = new THREE.Mesh(this.box(w - 0.06, 0.16, 0.06), this.castIronMat);
        fascia.position.set(0, 0.74, d / 2 - 0.035);
        inner.add(fascia);
        for (let i = 0; i < 6; i++) {
          const kx = -0.72 + i * 0.288;
          const bezel = new THREE.Mesh(this.cyl(0.038, 0.038, 0.02), this.brassMat);
          bezel.rotation.x = Math.PI / 2;
          bezel.position.set(kx, 0.74, d / 2 - 0.004);
          const knob = new THREE.Mesh(this.cyl(0.026, 0.03, 0.032), i % 2 === 0 ? this.enamelRedMat : this.castIronMat);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(kx, 0.74, d / 2 + 0.01);
          inner.add(bezel, knob);
        }
        // Polished brass chef's bullnose towel rail spanning front
        const towelRail = new THREE.Mesh(this.cyl(0.016, 0.016, w - 0.12), this.brassMat);
        towelRail.rotation.z = Math.PI / 2;
        towelRail.position.set(0, 0.83, d / 2 + 0.035);
        inner.add(towelRail);
        for (const rx of [-w / 2 + 0.1, w / 2 - 0.1]) {
          const bracket = new THREE.Mesh(this.box(0.03, 0.03, 0.075), this.brassMat);
          bracket.position.set(rx, 0.83, d / 2);
          inner.add(bracket);
        }

        // Recessed cast-iron cooktop drip pan & stainless perimeter rim
        const cooktopRim = new THREE.Mesh(this.box(w - 0.04, 0.05, d - 0.06), this.steelMat);
        cooktopRim.position.y = 0.875;
        cooktopRim.receiveShadow = true;
        const dripPan = new THREE.Mesh(this.box(w - 0.16, 0.02, d - 0.18), this.castIronMat);
        dripPan.position.y = 0.898;
        inner.add(cooktopRim, dripPan);

        // 4 Cast-iron spider grates with realistic cross-bars & concentric gas flame rings!
        const burnerCoords: Array<[number, number, boolean]> = [
          [-0.5, 0.13, true],
          [0.5, 0.13, true],
          [-0.5, -0.2, false],
          [0.5, -0.2, true],
        ];
        for (const [bx, bz, lit] of burnerCoords) {
          const ring = new THREE.Mesh(this.cyl(0.175, 0.185, 0.032), this.castIronMat);
          ring.position.set(bx, 0.92, bz);
          const barX = new THREE.Mesh(this.box(0.34, 0.026, 0.034), this.castIronMat);
          barX.position.set(bx, 0.926, bz);
          const barZ = new THREE.Mesh(this.box(0.034, 0.026, 0.34), this.castIronMat);
          barZ.position.set(bx, 0.926, bz);
          const burnerCap = new THREE.Mesh(this.cyl(0.065, 0.072, 0.028), this.brassMat);
          burnerCap.position.set(bx, 0.922, bz);
          inner.add(ring, barX, barZ, burnerCap);
          if (lit) {
            const blueRing = new THREE.Mesh(this.cyl(0.105, 0.115, 0.022), this.blueFlameMat);
            blueRing.position.set(bx, 0.928, bz);
            const flameCore = new THREE.Mesh(this.cyl(0.068, 0.082, 0.03), this.stoveFlameMat);
            flameCore.position.set(bx, 0.935, bz);
            inner.add(blueRing, flameCore);
          }
        }

        // Hero Cookware Props on Cooktop:
        // 1) Hammered French Copper Stockpot on front-left burner with brass loop handles & tilted lid
        const potBody = new THREE.Mesh(this.cyl(0.165, 0.15, 0.24), this.copperMat);
        potBody.position.set(-0.5, 1.06, 0.13);
        potBody.castShadow = true;
        const potRim = new THREE.Mesh(this.cyl(0.175, 0.175, 0.022), this.brassMat);
        potRim.position.set(-0.5, 1.18, 0.13);
        const potBroth = new THREE.Mesh(this.cyl(0.15, 0.15, 0.014), this.butterGoldMat);
        potBroth.position.set(-0.5, 1.168, 0.13);
        const potLid = new THREE.Mesh(this.cyl(0.165, 0.172, 0.02), this.copperMat);
        potLid.position.set(-0.46, 1.2, 0.11);
        potLid.rotation.z = -0.18;
        const lidKnob = new THREE.Mesh(this.cyl(0.024, 0.018, 0.036), this.brassMat);
        lidKnob.position.set(-0.455, 1.225, 0.11);
        inner.add(potBody, potRim, potBroth, potLid, lidKnob);
        for (const hx of [-0.18, 0.18]) {
          const ear = new THREE.Mesh(this.box(0.04, 0.025, 0.06), this.brassMat);
          ear.position.set(-0.5 + hx, 1.12, 0.13);
          inner.add(ear);
        }

        // 2) Cast-iron sauté skillet on front-right burner with riveted chrome handle & sizzling steak/sauce
        const skillet = new THREE.Mesh(this.cyl(0.175, 0.145, 0.065), this.castIronMat);
        skillet.position.set(0.5, 0.972, 0.13);
        skillet.castShadow = true;
        const sauce = new THREE.Mesh(this.cyl(0.145, 0.145, 0.014), this.mahoganyMat);
        sauce.position.set(0.5, 0.995, 0.13);
        const panHandle = new THREE.Mesh(this.box(0.03, 0.018, 0.24), this.chromeMat);
        panHandle.position.set(0.56, 1.01, 0.34);
        panHandle.rotation.y = 0.24;
        panHandle.rotation.x = -0.12;
        inner.add(skillet, sauce, panHandle);

        // 3) Copper reduction saucepan on rear-right burner
        const saucePot = new THREE.Mesh(this.cyl(0.12, 0.11, 0.13), this.copperMat);
        saucePot.position.set(0.5, 1.005, -0.2);
        saucePot.castShadow = true;
        const sauceHandle = new THREE.Mesh(this.box(0.18, 0.018, 0.024), this.brassMat);
        sauceHandle.position.set(0.34, 1.05, -0.2);
        inner.add(saucePot, sauceHandle);

        // Stainless High-Shelf Riser Backsplash (structurally connects range to exhaust canopy — no floating box!)
        const riserBack = new THREE.Mesh(this.box(w - 0.08, 1.24, 0.07), this.steelMat);
        riserBack.position.set(0, 1.5, -d / 2 + 0.065);
        riserBack.castShadow = true;
        riserBack.receiveShadow = true;
        inner.add(riserBack);
        for (const px of [-w / 2 + 0.08, w / 2 - 0.08]) {
          const riserPost = new THREE.Mesh(this.box(0.065, 1.28, 0.09), this.darkSteelMat);
          riserPost.position.set(px, 1.52, -d / 2 + 0.08);
          inner.add(riserPost);
        }
        // Mid-height stainless salamander / spice shelf with oil bottle, copper tins & stacked plates
        const spiceShelf = new THREE.Mesh(this.box(w - 0.14, 0.04, 0.24), this.steelMat);
        spiceShelf.position.set(0, 1.48, -d / 2 + 0.18);
        spiceShelf.castShadow = true;
        inner.add(spiceShelf);
        const oilBottle = new THREE.Mesh(this.cyl(0.026, 0.036, 0.18), this.plantMat);
        oilBottle.position.set(-0.62, 1.59, -d / 2 + 0.18);
        const oilSpout = new THREE.Mesh(this.cyl(0.008, 0.014, 0.05), this.brassMat);
        oilSpout.position.set(-0.62, 1.7, -d / 2 + 0.18);
        inner.add(oilBottle, oilSpout);
        for (let t = 0; t < 3; t++) {
          const tin = new THREE.Mesh(this.cyl(0.034, 0.034, 0.09), t === 1 ? this.copperMat : this.brassMat);
          tin.position.set(-0.34 + t * 0.11, 1.545, -d / 2 + 0.18);
          inner.add(tin);
        }
        for (let p = 0; p < 3; p++) {
          const plate = new THREE.Mesh(this.cyl(0.11, 0.09, 0.016), this.porcelainMat);
          plate.position.set(0.42, 1.51 + p * 0.019, -d / 2 + 0.18);
          inner.add(plate);
        }

        // Hanging stainless utensil rail beneath spice shelf (ladle, slotted spatula, whisk)
        const utRail = new THREE.Mesh(this.cyl(0.011, 0.011, w - 0.34, 8), this.chromeMat);
        utRail.rotation.z = Math.PI / 2;
        utRail.position.set(0, 1.36, -d / 2 + 0.13);
        inner.add(utRail);
        for (const [ux, headW, headH] of [
          [-0.46, 0.055, 0.055],
          [-0.22, 0.068, 0.085],
          [0.04, 0.044, 0.075],
          [0.28, 0.052, 0.052],
        ]) {
          const stem = new THREE.Mesh(this.cyl(0.008, 0.008, 0.22, 6), this.chromeMat);
          stem.position.set(ux, 1.24, -d / 2 + 0.135);
          const head = new THREE.Mesh(this.box(headW, headH, 0.016), ux > 0.1 ? this.brassMat : this.chromeMat);
          head.position.set(ux, 1.11, -d / 2 + 0.135);
          inner.add(stem, head);
        }

        // Architectural Sloped Commercial Canopy Exhaust Hood + Angled Chrome Grease Baffles + Warm LED Strip + Chimney
        const hoodApron = new THREE.Mesh(this.box(w, 0.14, d + 0.08), this.steelMat);
        hoodApron.position.set(0, 2.14, 0.02);
        hoodApron.castShadow = true;
        const hoodSlopeMid = new THREE.Mesh(this.box(w - 0.14, 0.15, d - 0.14), this.steelMat);
        hoodSlopeMid.position.set(0, 2.28, -0.08);
        hoodSlopeMid.castShadow = true;
        const hoodCrown = new THREE.Mesh(this.box(w - 0.34, 0.12, d - 0.34), this.darkSteelMat);
        hoodCrown.position.set(0, 2.41, -0.16);
        const exhaustDuct = new THREE.Mesh(this.box(0.46, 0.34, 0.36), this.steelMat);
        exhaustDuct.position.set(0, 2.62, -0.2);
        // Dark recessed grease baffle tray + 5 angled brushed-chrome grease filter panels
        const baffleRecess = new THREE.Mesh(this.box(w - 0.14, 0.04, d - 0.08), this.castIronMat);
        baffleRecess.position.set(0, 2.06, 0.02);
        for (let b = 0; b < 5; b++) {
          const bx = -0.68 + b * 0.34;
          const bafflePanel = new THREE.Mesh(this.box(0.28, 0.026, 0.42), this.chromeMat);
          bafflePanel.position.set(bx, 2.045, -0.12);
          bafflePanel.rotation.x = 0.24;
          inner.add(bafflePanel);
        }
        // Full-width glowing warm-white LED task-light strip illuminating the cooktop!
        const hoodLight = new THREE.Mesh(this.box(w - 0.24, 0.024, 0.08), this.hoodLedMat);
        hoodLight.position.set(0, 2.05, 0.24);
        // Brass rivet trim along front lip of canopy hood
        const hoodTrim = new THREE.Mesh(this.box(w + 0.01, 0.024, 0.024), this.brassMat);
        hoodTrim.position.set(0, 2.08, d / 2 + 0.06);
        inner.add(hoodApron, hoodSlopeMid, hoodCrown, exhaustDuct, baffleRecess, hoodLight, hoodTrim);
        break;
      }

      case 'kitchen_oven': {
        // Commercial Rational / Rotary Deck Baking Oven on Sheet-Pan Stand (+Z front)
        // Tubular steel lower stand + sheet-pan rack holding 3 aluminum trays
        for (const [lx, lz] of [
          [-w / 2 + 0.13, -d / 2 + 0.13],
          [w / 2 - 0.13, -d / 2 + 0.13],
          [-w / 2 + 0.13, d / 2 - 0.13],
          [w / 2 - 0.13, d / 2 - 0.13],
        ]) {
          const foot = new THREE.Mesh(this.cyl(0.044, 0.048, 0.03), this.castIronMat);
          foot.position.set(lx, 0.015, lz);
          const leg = new THREE.Mesh(this.cyl(0.035, 0.035, 0.58), this.steelMat);
          leg.position.set(lx, 0.31, lz);
          inner.add(foot, leg);
        }
        const rackBottom = new THREE.Mesh(this.box(w - 0.22, 0.035, d - 0.22), this.darkSteelMat);
        rackBottom.position.y = 0.14;
        inner.add(rackBottom);
        // 3 stacked commercial sheet pans inside lower stand
        for (let t = 0; t < 3; t++) {
          const tray = new THREE.Mesh(this.box(w - 0.44, 0.022, d - 0.26), this.chromeMat);
          tray.position.set(0, 0.24 + t * 0.11, 0.02);
          inner.add(tray);
        }

        // Upper insulated stainless oven chamber (y = 0.58..1.52)
        const chamber = new THREE.Mesh(this.box(w - 0.08, 0.94, d - 0.1), this.steelMat);
        chamber.position.y = 1.05;
        chamber.castShadow = true;
        chamber.receiveShadow = true;
        inner.add(chamber);
        // Dark gunmetal top/bottom collar trim & recessed side vents
        const topCollar = new THREE.Mesh(this.box(w - 0.04, 0.06, d - 0.06), this.darkSteelMat);
        topCollar.position.y = 1.54;
        const botCollar = new THREE.Mesh(this.box(w - 0.04, 0.05, d - 0.06), this.darkSteelMat);
        botCollar.position.y = 0.59;
        inner.add(topCollar, botCollar);

        // Large panoramic double-paned baking door on left-center (+Z)
        const doorX = -0.22;
        const doorOuter = new THREE.Mesh(this.box(1.18, 0.74, 0.05), this.darkSteelMat);
        doorOuter.position.set(doorX, 1.06, d / 2 - 0.04);
        const cavityGlow = new THREE.Mesh(this.box(0.96, 0.52, 0.03), this.ovenGlowMat);
        cavityGlow.position.set(doorX, 1.06, d / 2 - 0.02);
        const cavityLedBar = new THREE.Mesh(this.box(0.84, 0.024, 0.024), this.hoodLedMat);
        cavityLedBar.position.set(doorX, 1.29, d / 2 - 0.008);
        // Wire racks & golden roast / artisan baguettes visible inside glowing oven!
        for (const ry of [0.95, 1.14]) {
          const rackBar = new THREE.Mesh(this.box(0.92, 0.018, 0.035), this.castIronMat);
          rackBar.position.set(doorX, ry, d / 2 - 0.005);
          inner.add(rackBar);
        }
        const roastDish = new THREE.Mesh(this.box(0.32, 0.06, 0.04), this.porcelainMat);
        roastDish.position.set(doorX - 0.2, 0.99, d / 2 - 0.004);
        const roastTop = new THREE.Mesh(this.cyl(0.11, 0.13, 0.08), this.copperMat);
        roastTop.position.set(doorX - 0.2, 1.045, d / 2 - 0.004);
        const baguette1 = new THREE.Mesh(this.box(0.34, 0.065, 0.038), this.butterGoldMat);
        baguette1.position.set(doorX + 0.22, 1.19, d / 2 - 0.004);
        const baguette2 = new THREE.Mesh(this.box(0.28, 0.06, 0.038), this.butterGoldMat);
        baguette2.position.set(doorX - 0.18, 1.19, d / 2 - 0.004);
        const doorGlass = new THREE.Mesh(this.box(0.98, 0.54, 0.016), this.glassMat);
        doorGlass.position.set(doorX, 1.06, d / 2 + 0.012);
        // Heavy vertical chrome oven handle with insulated black grip & left hinges
        const handleBar = new THREE.Mesh(this.cyl(0.018, 0.018, 0.44), this.chromeMat);
        handleBar.position.set(doorX + 0.52, 1.06, d / 2 + 0.048);
        const grip = new THREE.Mesh(this.cyl(0.024, 0.024, 0.22), this.castIronMat);
        grip.position.set(doorX + 0.52, 1.06, d / 2 + 0.048);
        for (const hy of [0.87, 1.25]) {
          const standOff = new THREE.Mesh(this.box(0.026, 0.026, 0.065), this.brassMat);
          standOff.position.set(doorX + 0.52, hy, d / 2 + 0.015);
          const hinge = new THREE.Mesh(this.box(0.045, 0.09, 0.045), this.chromeMat);
          hinge.position.set(doorX - 0.57, hy, d / 2 - 0.01);
          inner.add(standOff, hinge);
        }
        inner.add(doorOuter, cavityGlow, cavityLedBar, roastDish, roastTop, baguette1, baguette2, doorGlass, handleBar, grip);

        // Right-side commercial digital/analog control column (+Z)
        const ctrlX = 0.64;
        const ctrlTrim = new THREE.Mesh(this.box(0.45, 0.77, 0.042), this.chromeMat);
        ctrlTrim.position.set(ctrlX, 1.06, d / 2 - 0.042);
        const ctrlPanel = new THREE.Mesh(this.box(0.42, 0.74, 0.05), this.castIronMat);
        ctrlPanel.position.set(ctrlX, 1.06, d / 2 - 0.036);
        const tempDisplay = new THREE.Mesh(this.box(0.28, 0.11, 0.022), this.blueFlameMat);
        tempDisplay.position.set(ctrlX, 1.32, d / 2 - 0.008);
        const redBadge = new THREE.Mesh(this.box(0.24, 0.045, 0.02), this.enamelRedMat);
        redBadge.position.set(ctrlX, 0.78, d / 2 - 0.008);
        inner.add(ctrlTrim, ctrlPanel, tempDisplay, redBadge);
        for (let k = 0; k < 3; k++) {
          const ky = 1.17 - k * 0.14;
          const ring = new THREE.Mesh(this.cyl(0.042, 0.042, 0.02), this.brassMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(ctrlX - 0.05, ky, d / 2 - 0.005);
          const dial = new THREE.Mesh(this.cyl(0.03, 0.032, 0.03), this.steelMat);
          dial.rotation.x = Math.PI / 2;
          dial.position.set(ctrlX - 0.05, ky, d / 2 + 0.008);
          const pilot = new THREE.Mesh(this.cyl(0.014, 0.014, 0.02), k === 0 ? this.lampShadeGreen : this.ovenGlowMat);
          pilot.rotation.x = Math.PI / 2;
          pilot.position.set(ctrlX + 0.1, ky, d / 2 - 0.004);
          inner.add(ring, dial, pilot);
        }

        // Top flanged exhaust flue chimney + heat vent louvers + brass thermometer dial
        const flueBase = new THREE.Mesh(this.cyl(0.14, 0.16, 0.08), this.darkSteelMat);
        flueBase.position.set(0.56, 1.6, -0.14);
        const fluePipe = new THREE.Mesh(this.cyl(0.105, 0.115, 0.44), this.steelMat);
        fluePipe.position.set(0.56, 1.84, -0.14);
        fluePipe.castShadow = true;
        const flueCap = new THREE.Mesh(this.cyl(0.145, 0.12, 0.05), this.darkSteelMat);
        flueCap.position.set(0.56, 2.08, -0.14);
        inner.add(flueBase, fluePipe, flueCap);
        for (let v = 0; v < 4; v++) {
          const ventBar = new THREE.Mesh(this.box(0.86, 0.025, 0.04), this.castIronMat);
          ventBar.position.set(-0.22, 1.58, -0.24 + v * 0.14);
          inner.add(ventBar);
        }
        break;
      }

      case 'kitchen_fridge': {
        // Commercial Hoshizaki Reach-In Glass & Stainless Refrigerator (+Z front)
        // 4 heavy caster/leveling feet
        for (const [lx, lz] of [
          [-w / 2 + 0.14, -d / 2 + 0.14],
          [w / 2 - 0.14, -d / 2 + 0.14],
          [-w / 2 + 0.14, d / 2 - 0.14],
          [w / 2 - 0.14, d / 2 - 0.14],
        ]) {
          const caster = new THREE.Mesh(this.cyl(0.042, 0.046, 0.08), this.castIronMat);
          caster.position.set(lx, 0.04, lz);
          inner.add(caster);
        }

        // Main stainless steel insulated shell (y = 0.08..2.02)
        const cabinet = new THREE.Mesh(this.box(w - 0.08, 1.84, d - 0.1), this.steelMat);
        cabinet.position.y = 1.0;
        cabinet.castShadow = true;
        cabinet.receiveShadow = true;
        inner.add(cabinet);
        // Side panel decorative stainless ribs so side/rear views never look bare
        for (const sx of [-(w / 2 - 0.036), w / 2 - 0.036]) {
          for (const ry of [0.36, 1.02, 1.86]) {
            const sideBand = new THREE.Mesh(this.box(0.018, 0.035, d - 0.14), this.darkSteelMat);
            sideBand.position.set(sx, ry, 0);
            inner.add(sideBand);
          }
        }

        // Bottom louvered compressor grille (+Z)
        const grilleBox = new THREE.Mesh(this.box(w - 0.14, 0.24, 0.04), this.castIronMat);
        grilleBox.position.set(0, 0.21, d / 2 - 0.04);
        inner.add(grilleBox);
        for (let s = 0; s < 4; s++) {
          const slat = new THREE.Mesh(this.box(w - 0.2, 0.018, 0.045), this.steelMat);
          slat.position.set(0, 0.13 + s * 0.052, d / 2 - 0.025);
          inner.add(slat);
        }

        // Top digital header canopy with cyan temp readout & status LEDs (+Z)
        const header = new THREE.Mesh(this.box(w - 0.06, 0.18, d - 0.08), this.darkSteelMat);
        header.position.set(0, 1.97, 0);
        header.castShadow = true;
        const ctrlBezel = new THREE.Mesh(this.box(w - 0.2, 0.11, 0.03), this.castIronMat);
        ctrlBezel.position.set(0, 1.97, d / 2 - 0.03);
        const tempLed = new THREE.Mesh(this.box(0.24, 0.065, 0.025), this.blueFlameMat);
        tempLed.position.set(-0.08, 1.97, d / 2 - 0.015);
        const powerLed = new THREE.Mesh(this.cyl(0.015, 0.015, 0.025, 8), this.lampShadeGreen);
        powerLed.rotation.x = Math.PI / 2;
        powerLed.position.set(0.16, 1.97, d / 2 - 0.015);
        // Brass-rimmed analog temperature dial beside digital LED readout
        const dialRim = new THREE.Mesh(this.cyl(0.044, 0.044, 0.024, 10), this.brassMat);
        dialRim.rotation.x = Math.PI / 2;
        dialRim.position.set(0.28, 1.97, d / 2 - 0.016);
        const dialFace = new THREE.Mesh(this.cyl(0.034, 0.034, 0.028, 10), this.porcelainMat);
        dialFace.rotation.x = Math.PI / 2;
        dialFace.position.set(0.28, 1.97, d / 2 - 0.014);
        const dialNeedle = new THREE.Mesh(this.box(0.006, 0.026, 0.006), this.enamelRedMat);
        dialNeedle.position.set(0.286, 1.976, d / 2 - 0.001);
        dialNeedle.rotation.z = -0.42;
        inner.add(header, ctrlBezel, tempLed, powerLed, dialRim, dialFace, dialNeedle);
        // Upper compressor cooling louvers along left side of header canopy
        for (let lv = 0; lv < 3; lv++) {
          const upperSlat = new THREE.Mesh(this.box(0.14, 0.012, 0.022), this.steelMat);
          upperSlat.position.set(-0.29, 1.94 + lv * 0.03, d / 2 - 0.015);
          inner.add(upperSlat);
        }

        // Upper Glass Merchandiser Door (y = 1.04..1.84) with illuminated interior shelves & fresh ingredients!
        const gasketTop = new THREE.Mesh(this.box(w - 0.12, 0.82, 0.04), this.castIronMat);
        gasketTop.position.set(0, 1.44, d / 2 - 0.042);
        const interiorBack = new THREE.Mesh(this.box(w - 0.26, 0.68, 0.028), this.fridgeInteriorMat);
        interiorBack.position.set(0, 1.44, d / 2 - 0.025);
        inner.add(gasketTop, interiorBack);
        // Twin vertical backlit cooler LED display strips framing the glass interior
        for (const lx of [-(w / 2 - 0.15), w / 2 - 0.15]) {
          const sideLed = new THREE.Mesh(this.box(0.018, 0.64, 0.018), this.hoodLedMat);
          sideLed.position.set(lx, 1.44, d / 2 - 0.012);
          inner.add(sideLed);
        }
        // Stainless perimeter door frame strips around the glass window
        const fTop = new THREE.Mesh(this.box(w - 0.14, 0.065, 0.04), this.steelMat);
        fTop.position.set(0, 1.81, d / 2 - 0.02);
        const fBot = new THREE.Mesh(this.box(w - 0.14, 0.065, 0.04), this.steelMat);
        fBot.position.set(0, 1.07, d / 2 - 0.02);
        const fLeft = new THREE.Mesh(this.box(0.065, 0.8, 0.04), this.steelMat);
        fLeft.position.set(-(w / 2 - 0.1), 1.44, d / 2 - 0.02);
        const fRight = new THREE.Mesh(this.box(0.065, 0.8, 0.04), this.steelMat);
        fRight.position.set(w / 2 - 0.1, 1.44, d / 2 - 0.02);
        inner.add(fTop, fBot, fLeft, fRight);
        // 3 interior chrome wire shelves stocked with colorful fresh ingredients!
        for (const sy of [1.22, 1.45, 1.66]) {
          const shelfBar = new THREE.Mesh(this.box(w - 0.28, 0.018, 0.032), this.chromeMat);
          shelfBar.position.set(0, sy, d / 2 - 0.008);
          inner.add(shelfBar);
        }
        // Top shelf: milk jugs & butter blocks
        for (const mx of [-0.18, -0.06]) {
          const milk = new THREE.Mesh(this.cyl(0.035, 0.038, 0.11, 10), this.porcelainMat);
          milk.position.set(mx, 1.72, d / 2 - 0.008);
          inner.add(milk);
        }
        const butter = new THREE.Mesh(this.box(0.16, 0.06, 0.034), this.butterGoldMat);
        butter.position.set(0.14, 1.7, d / 2 - 0.008);
        inner.add(butter);
        // Middle shelf: tomato crate & leafy greens
        const tomCrate = new THREE.Mesh(this.box(0.22, 0.09, 0.036), this.enamelRedMat);
        tomCrate.position.set(-0.14, 1.505, d / 2 - 0.008);
        const vegCrate = new THREE.Mesh(this.box(0.22, 0.095, 0.036), this.plantMat);
        vegCrate.position.set(0.14, 1.508, d / 2 - 0.008);
        inner.add(tomCrate, vegCrate);
        // Bottom shelf: chilled wine / stock bottles
        for (const bx of [-0.18, -0.05, 0.08, 0.2]) {
          const bot = new THREE.Mesh(this.cyl(0.028, 0.032, 0.15, 8), bx < 0 ? this.plantMat : this.lampShadeAmber);
          bot.position.set(bx, 1.3, d / 2 - 0.008);
          inner.add(bot);
        }
        // Crystal-clear front glass pane + vertical tubular chrome handle on right
        const fridgeGlass = new THREE.Mesh(this.box(w - 0.24, 0.68, 0.014), this.glassMat);
        fridgeGlass.position.set(0, 1.44, d / 2 + 0.006);
        const topHandle = new THREE.Mesh(this.cyl(0.016, 0.016, 0.48, 8), this.chromeMat);
        topHandle.position.set(w / 2 - 0.12, 1.44, d / 2 + 0.042);
        for (const hy of [1.23, 1.65]) {
          const bracket = new THREE.Mesh(this.box(0.024, 0.024, 0.055), this.darkSteelMat);
          bracket.position.set(w / 2 - 0.12, hy, d / 2 + 0.016);
          inner.add(bracket);
        }
        inner.add(fridgeGlass, topHandle);

        // Lower Solid Stainless Freezer Door (y = 0.36..0.98) with recessed gasket & chrome vertical handle
        const gasketBot = new THREE.Mesh(this.box(w - 0.12, 0.62, 0.04), this.castIronMat);
        gasketBot.position.set(0, 0.67, d / 2 - 0.042);
        const lowDoor = new THREE.Mesh(this.box(w - 0.16, 0.58, 0.04), this.steelMat);
        lowDoor.position.set(0, 0.67, d / 2 - 0.022);
        const lowHandle = new THREE.Mesh(this.cyl(0.016, 0.016, 0.36, 8), this.chromeMat);
        lowHandle.position.set(w / 2 - 0.12, 0.68, d / 2 + 0.036);
        for (const hy of [0.52, 0.84]) {
          const bracket = new THREE.Mesh(this.box(0.024, 0.024, 0.052), this.darkSteelMat);
          bracket.position.set(w / 2 - 0.12, hy, d / 2 + 0.01);
          inner.add(bracket);
        }
        inner.add(gasketBot, lowDoor, lowHandle);
        break;
      }

      case 'kitchen_sink': {
        // Commercial Twin-Basin Pre-Rinse Stainless Sink (+Z front, -Z backsplash)
        // Tubular stainless legs with H-frame cross bracing, under-sink P-trap plumbing & slatted drainage undershelf
        const legCoords: Array<[number, number]> = [
          [-w / 2 + 0.12, -d / 2 + 0.12],
          [w / 2 - 0.12, -d / 2 + 0.12],
          [-w / 2 + 0.12, d / 2 - 0.12],
          [w / 2 - 0.12, d / 2 - 0.12],
        ];
        for (const [lx, lz] of legCoords) {
          const foot = new THREE.Mesh(this.cyl(0.042, 0.046, 0.03, 10), this.castIronMat);
          foot.position.set(lx, 0.015, lz);
          const leg = new THREE.Mesh(this.cyl(0.032, 0.032, 0.6, 10), this.chromeMat);
          leg.position.set(lx, 0.31, lz);
          inner.add(foot, leg);
        }
        // Under-sink twin chrome P-trap drain pipes & rear manifold waste pipe
        for (const px of [-0.46, 0.46]) {
          const downPipe = new THREE.Mesh(this.cyl(0.026, 0.026, 0.24, 8), this.chromeMat);
          downPipe.position.set(px, 0.5, -0.02);
          const trapElbow = new THREE.Mesh(this.torus(0.045, 0.02, 6, 10), this.chromeMat);
          trapElbow.position.set(px, 0.38, -0.06);
          trapElbow.rotation.y = Math.PI / 2;
          inner.add(downPipe, trapElbow);
        }
        const wastePipe = new THREE.Mesh(this.cyl(0.024, 0.024, 0.96, 8), this.darkSteelMat);
        wastePipe.rotation.z = Math.PI / 2;
        wastePipe.position.set(0, 0.38, -0.14);
        const wallDrain = new THREE.Mesh(this.cyl(0.028, 0.028, 0.36, 8), this.darkSteelMat);
        wallDrain.position.set(0, 0.2, -0.2);
        inner.add(wastePipe, wallDrain);

        // Lower drainage undershelf with stacked porcelain plates & blue detergent bottle
        const underShelf = new THREE.Mesh(this.box(w - 0.2, 0.035, d - 0.22), this.steelMat);
        underShelf.position.y = 0.22;
        inner.add(underShelf);
        for (let p = 0; p < 4; p++) {
          const stackPlate = new THREE.Mesh(this.cyl(0.13, 0.11, 0.018, 10), this.porcelainMat);
          stackPlate.position.set(-0.52, 0.25 + p * 0.022, 0.06);
          inner.add(stackPlate);
        }
        const soapJug = new THREE.Mesh(this.box(0.14, 0.24, 0.12), this.dishRackBlueMat);
        soapJug.position.set(0.54, 0.36, 0.06);
        const jugCap = new THREE.Mesh(this.cyl(0.026, 0.026, 0.04, 8), this.porcelainMat);
        jugCap.position.set(0.54, 0.5, 0.06);
        inner.add(soapJug, jugCap);

        // Recessed Twin Stainless Sink Tubs (real walls around sunken basins — not a flat sticker!)
        const tubFloor = new THREE.Mesh(this.box(w - 0.12, 0.08, d - 0.14), this.darkSteelMat);
        tubFloor.position.y = 0.62;
        tubFloor.castShadow = true;
        const apronFront = new THREE.Mesh(this.box(w - 0.08, 0.32, 0.08), this.steelMat);
        apronFront.position.set(0, 0.76, d / 2 - 0.08);
        apronFront.castShadow = true;
        const apronBack = new THREE.Mesh(this.box(w - 0.08, 0.32, 0.1), this.steelMat);
        apronBack.position.set(0, 0.76, -d / 2 + 0.09);
        const apronLeft = new THREE.Mesh(this.box(0.1, 0.32, d - 0.08), this.steelMat);
        apronLeft.position.set(-w / 2 + 0.09, 0.76, 0);
        const apronRight = new THREE.Mesh(this.box(0.1, 0.32, d - 0.08), this.steelMat);
        apronRight.position.set(w / 2 - 0.09, 0.76, 0);
        const centerDiv = new THREE.Mesh(this.box(0.1, 0.32, d - 0.16), this.steelMat);
        centerDiv.position.set(0, 0.76, 0);
        inner.add(tubFloor, apronFront, apronBack, apronLeft, apronRight, centerDiv);

        // Left basin: shimmering translucent soapy water + suds + soaking plates
        const soakWater = new THREE.Mesh(this.box(0.76, 0.06, 0.64), this.waterSurfaceMat);
        soakWater.position.set(-0.46, 0.81, 0.02);
        inner.add(soakWater);
        for (const [fx, fz, fr] of [
          [-0.62, 0.14, 0.09],
          [-0.44, -0.06, 0.11],
          [-0.28, 0.12, 0.08],
          [-0.54, -0.14, 0.075],
        ]) {
          const foam = new THREE.Mesh(this.cyl(fr, fr * 1.1, 0.03, 10), this.soapFoamMat);
          foam.position.set(fx, 0.845, fz);
          inner.add(foam);
        }
        const soakPlate = new THREE.Mesh(this.cyl(0.13, 0.12, 0.018, 10), this.porcelainMat);
        soakPlate.position.set(-0.36, 0.83, -0.02);
        soakPlate.rotation.z = 0.52;
        inner.add(soakPlate);

        // Right basin: chrome drain strainer + shallow rinse sheen + blue wire drying rack with upright clean white plates
        const drain = new THREE.Mesh(this.cyl(0.06, 0.06, 0.015, 10), this.chromeMat);
        drain.position.set(0.46, 0.67, 0.02);
        const rinseWater = new THREE.Mesh(this.box(0.74, 0.02, 0.62), this.waterSurfaceMat);
        rinseWater.position.set(0.46, 0.69, 0.02);
        const dryRack = new THREE.Mesh(this.box(0.62, 0.08, 0.5), this.dishRackBlueMat);
        dryRack.position.set(0.46, 0.72, 0.02);
        inner.add(drain, rinseWater, dryRack);
        for (let i = 0; i < 4; i++) {
          const uprightPlate = new THREE.Mesh(this.cyl(0.13, 0.12, 0.018, 10), this.porcelainMat);
          uprightPlate.rotation.z = Math.PI / 2 - 0.12;
          uprightPlate.position.set(0.28 + i * 0.11, 0.84, 0.02);
          inner.add(uprightPlate);
        }

        // High stainless backsplash (-Z) + commercial coiled gooseneck pre-rinse sprayer + hot/cold taps + soap pump
        const splash = new THREE.Mesh(this.box(w - 0.08, 0.38, 0.07), this.steelMat);
        splash.position.set(0, 1.1, -d / 2 + 0.075);
        splash.castShadow = true;
        const splashLip = new THREE.Mesh(this.box(w - 0.08, 0.03, 0.09), this.chromeMat);
        splashLip.position.set(0, 1.29, -d / 2 + 0.085);
        const pumpBottle = new THREE.Mesh(this.cyl(0.034, 0.038, 0.12, 8), this.lampShadeGreen);
        pumpBottle.position.set(-0.62, 0.98, -d / 2 + 0.15);
        const pumpNozzle = new THREE.Mesh(this.cyl(0.01, 0.01, 0.04, 6), this.chromeMat);
        pumpNozzle.position.set(-0.62, 1.06, -d / 2 + 0.15);
        inner.add(splash, splashLip, pumpBottle, pumpNozzle);

        // Central chrome mixing valve + red/blue tap handles
        const valve = new THREE.Mesh(this.box(0.24, 0.06, 0.08), this.chromeMat);
        valve.position.set(0, 1.06, -d / 2 + 0.13);
        const hotTap = new THREE.Mesh(this.cyl(0.026, 0.026, 0.04, 8), this.enamelRedMat);
        hotTap.rotation.x = Math.PI / 2;
        hotTap.position.set(-0.09, 1.06, -d / 2 + 0.17);
        const coldTap = new THREE.Mesh(this.cyl(0.026, 0.026, 0.04, 8), this.dishRackBlueMat);
        coldTap.rotation.x = Math.PI / 2;
        coldTap.position.set(0.09, 1.06, -d / 2 + 0.17);
        // Tall commercial pre-rinse riser + gleaming chrome coiled spring rings + angled sprayer nozzle
        const riser = new THREE.Mesh(this.cyl(0.022, 0.026, 0.56, 8), this.chromeMat);
        riser.position.set(0, 1.34, -d / 2 + 0.14);
        inner.add(valve, hotTap, coldTap, riser);
        for (let r = 0; r < 6; r++) {
          const coil = new THREE.Mesh(this.torus(0.036, 0.008, 6, 10), this.chromeMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(0, 1.2 + r * 0.052, -d / 2 + 0.14);
          inner.add(coil);
        }
        const archArm = new THREE.Mesh(this.cyl(0.018, 0.018, 0.34, 8), this.chromeMat);
        archArm.rotation.x = Math.PI / 2 - 0.25;
        archArm.position.set(0, 1.56, -d / 2 + 0.29);
        const sprayHead = new THREE.Mesh(this.cyl(0.026, 0.048, 0.09, 10), this.castIronMat);
        sprayHead.position.set(0, 1.48, -d / 2 + 0.44);
        inner.add(archArm, sprayHead);
        break;
      }

      case 'kitchen_prep_table': {
        // Commercial Refrigerated Stainless Prep Counter (Kitchen Hero Standard: GN pans + sloped glass sneeze guard + hinoki board + LED temp readout, +Z front)
        const salmonMat = this.mat(
          'prep_salmon',
          () => new THREE.MeshStandardMaterial({ color: '#F2825C', roughness: 0.36, metalness: 0.04 })
        );
        const herbGreenMat = this.mat(
          'prep_greens',
          () => new THREE.MeshStandardMaterial({ color: '#45A049', roughness: 0.72, metalness: 0.02 })
        );
        const beefMarbledMat = this.mat(
          'prep_beef',
          () => new THREE.MeshStandardMaterial({ color: '#9E3236', roughness: 0.42, metalness: 0.05 })
        );
        const ledGreenMat = this.mat(
          'prep_led_green',
          () =>
            new THREE.MeshStandardMaterial({
              color: '#5BFFB0',
              emissive: '#22E88C',
              emissiveIntensity: 1.9,
              roughness: 0.2,
            })
        );

        // 4 adjustable metallic leveling legs / rubber caster feet
        for (const [lx, lz] of [
          [-w / 2 + 0.14, -d / 2 + 0.14],
          [w / 2 - 0.14, -d / 2 + 0.14],
          [-w / 2 + 0.14, d / 2 - 0.14],
          [w / 2 - 0.14, d / 2 - 0.14],
        ]) {
          const pad = new THREE.Mesh(this.cyl(0.048, 0.052, 0.026, 10), this.castIronMat);
          pad.position.set(lx, 0.013, lz);
          const leg = new THREE.Mesh(this.cyl(0.032, 0.036, 0.09, 10), this.chromeMat);
          leg.position.set(lx, 0.068, lz);
          inner.add(pad, leg);
        }

        // Brushed stainless refrigerated undercounter body + recessed toe-kick shadow strip
        const kick = new THREE.Mesh(this.box(w - 0.18, 0.06, d - 0.22), this.darkSteelMat);
        kick.position.y = 0.11;
        const baseCab = new THREE.Mesh(this.box(w - 0.08, 0.69, d - 0.12), this.steelMat);
        baseCab.position.y = 0.465;
        baseCab.castShadow = true;
        baseCab.receiveShadow = true;
        inner.add(kick, baseCab);

        // Decorative side stainless seam bands so side views match stove/register craft
        for (const sx of [-(w / 2 - 0.038), w / 2 - 0.038]) {
          const sideBand = new THREE.Mesh(this.box(0.014, 0.03, d - 0.18), this.darkSteelMat);
          sideBand.position.set(sx, 0.46, 0);
          inner.add(sideBand);
        }

        // Twin recessed chilled stainless cabinet doors (+Z) with dark magnetic gaskets, recessed chrome bar handles & hinge knuckles
        for (const [dx, hingeSide] of [
          [-0.58, -1],
          [0.02, 1],
        ] as const) {
          const doorGasket = new THREE.Mesh(this.box(0.56, 0.56, 0.034), this.castIronMat);
          doorGasket.position.set(dx, 0.45, d / 2 - 0.055);
          const doorLeaf = new THREE.Mesh(this.box(0.51, 0.51, 0.032), this.steelMat);
          doorLeaf.position.set(dx, 0.45, d / 2 - 0.042);
          // Recessed horizontal chrome handle pocket near door top + ergonomic grip bar
          const pocket = new THREE.Mesh(this.box(0.32, 0.055, 0.016), this.darkSteelMat);
          pocket.position.set(dx, 0.62, d / 2 - 0.024);
          const handleBar = new THREE.Mesh(this.cyl(0.012, 0.012, 0.3, 8), this.chromeMat);
          handleBar.rotation.z = Math.PI / 2;
          handleBar.position.set(dx, 0.62, d / 2 - 0.004);
          for (const bx of [-0.13, 0.13]) {
            const standOff = new THREE.Mesh(this.box(0.02, 0.02, 0.03), this.darkSteelMat);
            standOff.position.set(dx + bx, 0.62, d / 2 - 0.018);
            inner.add(standOff);
          }
          // Twin chrome door hinge knuckles
          for (const hy of [0.28, 0.62]) {
            const hinge = new THREE.Mesh(this.cyl(0.011, 0.011, 0.045, 6), this.chromeMat);
            hinge.position.set(dx + hingeSide * 0.255, hy, d / 2 - 0.034);
            inner.add(hinge);
          }
          inner.add(doorGasket, doorLeaf, pocket, handleBar);
        }

        // Right-end compressor ventilation housing: recessed louver grille + digital green/cyan LED temperature readout
        const compVent = new THREE.Mesh(this.box(0.48, 0.56, 0.038), this.castIronMat);
        compVent.position.set(0.64, 0.45, d / 2 - 0.052);
        inner.add(compVent);
        for (let s = 0; s < 6; s++) {
          const slat = new THREE.Mesh(this.box(0.42, 0.016, 0.042), this.steelMat);
          slat.position.set(0.64, 0.22 + s * 0.072, d / 2 - 0.038);
          slat.rotation.x = 0.22;
          inner.add(slat);
        }
        // Digital temp readout bezel on upper right fascia
        const tempBezel = new THREE.Mesh(this.box(0.24, 0.085, 0.024), this.castIronMat);
        tempBezel.position.set(0.64, 0.695, d / 2 - 0.038);
        const tempDigits = new THREE.Mesh(this.box(0.14, 0.042, 0.022), this.blueFlameMat);
        tempDigits.position.set(0.61, 0.695, d / 2 - 0.028);
        const statusDot = new THREE.Mesh(this.cyl(0.012, 0.012, 0.024, 8), ledGreenMat);
        statusDot.rotation.x = Math.PI / 2;
        statusDot.position.set(0.72, 0.695, d / 2 - 0.027);
        inner.add(tempBezel, tempDigits, statusDot);

        // Thick brushed stainless worktop with front bullnose edge & rear upstand
        const worktop = new THREE.Mesh(this.box(w - 0.04, 0.068, d - 0.06), this.steelMat);
        worktop.position.y = 0.844;
        worktop.castShadow = true;
        worktop.receiveShadow = true;
        const frontLip = new THREE.Mesh(this.cyl(0.034, 0.034, w - 0.04, 10), this.chromeMat);
        frontLip.rotation.z = Math.PI / 2;
        frontLip.position.set(0, 0.844, d / 2 - 0.03);
        inner.add(worktop, frontLip);

        // Recessed Rear Refrigerated Gastronorm (GN) Ingredient Rail (-Z) with 5 colorful stainless hotel pans!
        const railHousing = new THREE.Mesh(this.box(w - 0.08, 0.14, 0.36), this.darkSteelMat);
        railHousing.position.set(0, 0.945, -d / 2 + 0.21);
        railHousing.castShadow = true;
        const railTrimFront = new THREE.Mesh(this.box(w - 0.06, 0.025, 0.025), this.chromeMat);
        railTrimFront.position.set(0, 1.015, -d / 2 + 0.385);
        inner.add(railHousing, railTrimFront);

        const panFillMats = [herbGreenMat, this.enamelRedMat, this.butterGoldMat, salmonMat, beefMarbledMat];
        for (let p = 0; p < 5; p++) {
          const px = -0.68 + p * 0.34;
          const panRim = new THREE.Mesh(this.box(0.305, 0.036, 0.28), this.chromeMat);
          panRim.position.set(px, 1.018, -d / 2 + 0.21);
          const panWell = new THREE.Mesh(this.box(0.265, 0.024, 0.24), this.darkSteelMat);
          panWell.position.set(px, 1.026, -d / 2 + 0.21);
          const panFood = new THREE.Mesh(this.box(0.245, 0.038, 0.215), panFillMats[p]);
          panFood.position.set(px, 1.036, -d / 2 + 0.21);
          inner.add(panRim, panWell, panFood);
        }

        // Sloped Tempered-Glass Sneeze Guard with chrome side support brackets over the GN rail!
        for (const bx of [-(w / 2 - 0.09), 0, w / 2 - 0.09]) {
          const post = new THREE.Mesh(this.cyl(0.014, 0.016, 0.32, 8), this.chromeMat);
          post.position.set(bx, 1.16, -d / 2 + 0.065);
          const arm = new THREE.Mesh(this.cyl(0.011, 0.011, 0.36, 6), this.chromeMat);
          arm.rotation.x = Math.PI / 2 + 0.28;
          arm.position.set(bx, 1.27, -d / 2 + 0.23);
          inner.add(post, arm);
        }
        const sneezeTopGlass = new THREE.Mesh(this.box(w - 0.12, 0.018, 0.36), this.glassMat);
        sneezeTopGlass.position.set(0, 1.275, -d / 2 + 0.23);
        sneezeTopGlass.rotation.x = 0.28;
        const sneezeFrontGlass = new THREE.Mesh(this.box(w - 0.12, 0.22, 0.018), this.glassMat);
        sneezeFrontGlass.position.set(0, 1.13, -d / 2 + 0.39);
        const sneezeChromeLip = new THREE.Mesh(this.box(w - 0.1, 0.022, 0.024), this.chromeMat);
        sneezeChromeLip.position.set(0, 1.23, -d / 2 + 0.395);
        const sneezeLedBar = new THREE.Mesh(this.box(w - 0.22, 0.016, 0.026), this.hoodLedMat);
        sneezeLedBar.position.set(0, 1.212, -d / 2 + 0.375);
        inner.add(sneezeTopGlass, sneezeFrontGlass, sneezeChromeLip, sneezeLedBar);

        // Wide front Hinoki/maple cutting board (+Z) with bolstered chef knife, diced garnishes, nested stainless prep bowls & squeeze bottle
        const boardBase = new THREE.Mesh(this.box(0.84, 0.044, 0.42), this.hinokiMat);
        boardBase.position.set(-0.34, 0.9, 0.19);
        boardBase.castShadow = true;
        boardBase.receiveShadow = true;
        const boardGroove = new THREE.Mesh(this.box(0.76, 0.008, 0.34), this.oakMat);
        boardGroove.position.set(-0.34, 0.923, 0.19);
        // Detailed chef knife: tapered steel blade + chrome bolster + dark riveted handle
        const blade = new THREE.Mesh(this.box(0.25, 0.008, 0.056), this.chromeMat);
        blade.position.set(-0.14, 0.935, 0.21);
        blade.rotation.y = 0.36;
        const bolster = new THREE.Mesh(this.box(0.024, 0.022, 0.036), this.chromeMat);
        bolster.position.set(-0.025, 0.938, 0.255);
        bolster.rotation.y = 0.36;
        const knifeHandle = new THREE.Mesh(this.box(0.11, 0.022, 0.028), this.castIronMat);
        knifeHandle.position.set(0.03, 0.94, 0.275);
        knifeHandle.rotation.y = 0.36;
        // Sliced tomatoes & diced green herbs on cutting board
        for (const [vx, vz] of [
          [-0.55, 0.16],
          [-0.47, 0.23],
          [-0.59, 0.25],
        ]) {
          const slice = new THREE.Mesh(this.cyl(0.034, 0.034, 0.015, 10), this.enamelRedMat);
          slice.position.set(vx, 0.935, vz);
          inner.add(slice);
        }
        const herbs = new THREE.Mesh(this.box(0.15, 0.018, 0.095), herbGreenMat);
        herbs.position.set(-0.36, 0.935, 0.13);
        inner.add(boardBase, boardGroove, blade, bolster, knifeHandle, herbs);

        // Nested stacked stainless prep bowls + sauce squeeze bottle + clean plating stack on right (+X)
        const bowlOuter = new THREE.Mesh(this.cyl(0.14, 0.085, 0.09, 12), this.chromeMat);
        bowlOuter.position.set(0.32, 0.923, 0.19);
        const bowlInner = new THREE.Mesh(this.cyl(0.115, 0.072, 0.075, 10), this.steelMat);
        bowlInner.position.set(0.32, 0.955, 0.19);
        const squeeze = new THREE.Mesh(this.cyl(0.03, 0.034, 0.155, 8), this.butterGoldMat);
        squeeze.position.set(0.55, 0.955, 0.14);
        const nozzle = new THREE.Mesh(this.cyl(0.006, 0.018, 0.048, 8), this.porcelainMat);
        nozzle.position.set(0.55, 1.052, 0.14);
        for (let p = 0; p < 3; p++) {
          const plate = new THREE.Mesh(this.cyl(0.115, 0.095, 0.016, 10), this.porcelainMat);
          plate.position.set(0.75, 0.888 + p * 0.019, 0.21);
          inner.add(plate);
        }
        inner.add(bowlOuter, bowlInner, squeeze, nozzle);
        break;
      }

      case 'kitchen_dishwasher': {
        // Commercial Hood-Type Pass-Through Dishmachine (Hobart style, +Z front)
        // 4 adjustable stainless legs
        for (const [lx, lz] of [
          [-w / 2 + 0.13, -d / 2 + 0.13],
          [w / 2 - 0.13, -d / 2 + 0.13],
          [-w / 2 + 0.13, d / 2 - 0.13],
          [w / 2 - 0.13, d / 2 - 0.13],
        ]) {
          const foot = new THREE.Mesh(this.cyl(0.04, 0.044, 0.03), this.castIronMat);
          foot.position.set(lx, 0.015, lz);
          const leg = new THREE.Mesh(this.cyl(0.032, 0.032, 0.18), this.chromeMat);
          leg.position.set(lx, 0.11, lz);
          inner.add(foot, leg);
        }

        // Lower wash-tank cabinet (y = 0.18..0.82)
        const washTank = new THREE.Mesh(this.box(w - 0.1, 0.64, d - 0.12), this.steelMat);
        washTank.position.y = 0.5;
        washTank.castShadow = true;
        washTank.receiveShadow = true;
        inner.add(washTank);
        // Dark control console recessed on front (+Z) with dual analog temp gauges (65°C / 85°C), digital status & start/stop buttons
        const consoleBezel = new THREE.Mesh(this.box(w - 0.18, 0.26, 0.045), this.castIronMat);
        consoleBezel.position.set(0, 0.64, d / 2 - 0.05);
        inner.add(consoleBezel);
        for (const gx of [-0.24, -0.08]) {
          const rim = new THREE.Mesh(this.cyl(0.05, 0.05, 0.022), this.brassMat);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(gx, 0.66, d / 2 - 0.025);
          const face = new THREE.Mesh(this.cyl(0.04, 0.04, 0.025), this.porcelainMat);
          face.rotation.x = Math.PI / 2;
          face.position.set(gx, 0.66, d / 2 - 0.022);
          inner.add(rim, face);
        }
        const statusLed = new THREE.Mesh(this.box(0.18, 0.065, 0.025), this.blueFlameMat);
        statusLed.position.set(0.14, 0.69, d / 2 - 0.024);
        const startBtn = new THREE.Mesh(this.cyl(0.024, 0.024, 0.03), this.lampShadeGreen);
        startBtn.rotation.x = Math.PI / 2;
        startBtn.position.set(0.1, 0.58, d / 2 - 0.022);
        const stopBtn = new THREE.Mesh(this.cyl(0.024, 0.024, 0.03), this.enamelRedMat);
        stopBtn.rotation.x = Math.PI / 2;
        stopBtn.position.set(0.2, 0.58, d / 2 - 0.022);
        // Lower sump access panel seam
        const accessPanel = new THREE.Mesh(this.box(w - 0.22, 0.24, 0.025), this.darkSteelMat);
        accessPanel.position.set(0, 0.34, d / 2 - 0.052);
        inner.add(statusLed, startBtn, stopBtn, accessPanel);

        // Pass-through dish-rack deck (y = 0.82..1.00) with visible blue commercial dish rack & upright white plates!
        const railDeck = new THREE.Mesh(this.box(w - 0.08, 0.04, d - 0.08), this.darkSteelMat);
        railDeck.position.y = 0.84;
        const dishRack = new THREE.Mesh(this.box(w - 0.24, 0.11, d - 0.24), this.dishRackBlueMat);
        dishRack.position.y = 0.91;
        inner.add(railDeck, dishRack);
        for (let p = 0; p < 4; p++) {
          const plate = new THREE.Mesh(this.cyl(0.11, 0.1, 0.016), this.porcelainMat);
          plate.rotation.z = Math.PI / 2;
          plate.position.set(-0.2 + p * 0.13, 0.97, 0);
          inner.add(plate);
        }
        // Twin rear vertical lift guide columns supporting upper hood
        for (const px of [-w / 2 + 0.12, w / 2 - 0.12]) {
          const guide = new THREE.Mesh(this.box(0.06, 0.78, 0.08), this.darkSteelMat);
          guide.position.set(px, 1.2, -d / 2 + 0.12);
          inner.add(guide);
        }

        // Upper liftable stainless hood canopy (y = 1.02..1.62) + beveled top + wrap-around U-shaped chrome lift handle!
        const upperHood = new THREE.Mesh(this.box(w - 0.08, 0.54, d - 0.1), this.steelMat);
        upperHood.position.y = 1.3;
        upperHood.castShadow = true;
        upperHood.receiveShadow = true;
        const hoodLip = new THREE.Mesh(this.box(w - 0.04, 0.045, d - 0.06), this.darkSteelMat);
        hoodLip.position.y = 1.03;
        const hoodCrown = new THREE.Mesh(this.box(w - 0.18, 0.07, d - 0.2), this.darkSteelMat);
        hoodCrown.position.y = 1.6;
        // Steam condenser vent chimney on top
        const steamVent = new THREE.Mesh(this.cyl(0.11, 0.12, 0.2), this.steelMat);
        steamVent.position.set(0, 1.72, -0.06);
        const ventCap = new THREE.Mesh(this.cyl(0.14, 0.12, 0.04), this.castIronMat);
        ventCap.position.set(0, 1.83, -0.06);
        // Iconic U-shaped tubular chrome hood pull handle spanning front & wrapping to both sides
        const handleFront = new THREE.Mesh(this.cyl(0.018, 0.018, w - 0.06), this.chromeMat);
        handleFront.rotation.z = Math.PI / 2;
        handleFront.position.set(0, 1.12, d / 2 + 0.055);
        for (const sx of [-(w / 2 - 0.04), w / 2 - 0.04]) {
          const handleSide = new THREE.Mesh(this.cyl(0.018, 0.018, d * 0.58), this.chromeMat);
          handleSide.rotation.x = Math.PI / 2;
          handleSide.position.set(sx, 1.12, 0.24);
          inner.add(handleSide);
        }
        inner.add(upperHood, hoodLip, hoodCrown, steamVent, ventCap, handleFront);
        break;
      }

      case 'wine_bar': {
        // High-Craft French Wine & Espresso Bar Counter (customer bar front faces +Z)
        const kick = new THREE.Mesh(this.box(w - 0.16, 0.1, d - 0.22), this.castIronMat);
        kick.position.y = 0.05;
        const base = new THREE.Mesh(this.box(w - 0.08, 0.88, d - 0.14), this.mahoganyMat);
        base.position.y = 0.54;
        base.castShadow = true;
        base.receiveShadow = true;
        inner.add(kick, base);

        // Recessed front wainscoting panels + vertical fluted pilasters (+Z)
        for (const px of [-0.62, 0, 0.62]) {
          const panel = new THREE.Mesh(this.box(0.46, 0.58, 0.03), this.woodMat);
          panel.position.set(px, 0.56, d / 2 - 0.068);
          const panelTrim = new THREE.Mesh(this.box(0.49, 0.61, 0.018), this.brassMat);
          panelTrim.position.set(px, 0.56, d / 2 - 0.072);
          inner.add(panel, panelTrim);
        }
        for (const pilX of [-0.9, -0.31, 0.31, 0.9]) {
          const pilaster = new THREE.Mesh(this.box(0.065, 0.86, 0.045), this.mahoganyMat);
          pilaster.position.set(pilX, 0.54, d / 2 - 0.058);
          inner.add(pilaster);
        }

        // Brass footrest rail with 3 support brackets (+Z)
        const footRail = new THREE.Mesh(this.cyl(0.024, 0.024, w - 0.16, 10), this.brassMat);
        footRail.rotation.z = Math.PI / 2;
        footRail.position.set(0, 0.18, d / 2 + 0.01);
        inner.add(footRail);
        for (const bx of [-0.72, 0, 0.72]) {
          const br = new THREE.Mesh(this.box(0.03, 0.03, 0.1), this.brassMat);
          br.position.set(bx, 0.18, d / 2 - 0.03);
          inner.add(br);
        }

        // Molded overhanging Carrara marble countertop with brass under-bevel
        const underTrim = new THREE.Mesh(this.box(w, 0.032, d - 0.08), this.brassMat);
        underTrim.position.y = 0.975;
        const marbleTop = new THREE.Mesh(this.box(w + 0.04, 0.068, d - 0.02), this.marbleMat);
        marbleTop.position.y = 1.025;
        marbleTop.castShadow = true;
        marbleTop.receiveShadow = true;
        inner.add(underTrim, marbleTop);

        // Mini Italian crimson-enamel espresso machine with portafilter & ceramic cups
        const espBody = new THREE.Mesh(this.box(0.42, 0.32, 0.3), this.enamelRedMat);
        espBody.position.set(-0.56, 1.22, -0.06);
        espBody.castShadow = true;
        const espBrow = new THREE.Mesh(this.box(0.42, 0.1, 0.14), this.chromeMat);
        espBrow.position.set(-0.56, 1.32, 0.1);
        const espTray = new THREE.Mesh(this.box(0.42, 0.04, 0.18), this.castIronMat);
        espTray.position.set(-0.56, 1.08, 0.12);
        const espCup = new THREE.Mesh(this.cyl(0.035, 0.026, 0.055, 8), this.porcelainMat);
        espCup.position.set(-0.56, 1.125, 0.13);
        const espGauge = new THREE.Mesh(this.cyl(0.028, 0.028, 0.02, 8), this.brassMat);
        espGauge.rotation.x = Math.PI / 2;
        espGauge.position.set(-0.56, 1.32, 0.175);
        inner.add(espBody, espBrow, espTray, espCup, espGauge);

        // Vintage Bordeaux & Champagne bottle lineup with necks, foil caps & cream labels
        for (const [bx, bodyMat, foilMat] of [
          [0.05, this.plantMat, this.enamelRedMat],
          [0.24, this.lampShadeAmber, this.brassMat],
          [0.43, this.plantMat, this.brassMat],
          [0.62, this.mahoganyMat, this.enamelRedMat],
        ] as const) {
          const bBody = new THREE.Mesh(this.cyl(0.042, 0.045, 0.22, 10), bodyMat);
          bBody.position.set(bx, 1.17, -0.14);
          const bNeck = new THREE.Mesh(this.cyl(0.014, 0.024, 0.11, 8), bodyMat);
          bNeck.position.set(bx, 1.33, -0.14);
          const bFoil = new THREE.Mesh(this.cyl(0.016, 0.016, 0.038, 8), foilMat);
          bFoil.position.set(bx, 1.375, -0.14);
          const bLabel = new THREE.Mesh(this.cyl(0.0455, 0.0455, 0.085, 10), this.porcelainMat);
          bLabel.position.set(bx, 1.18, -0.14);
          inner.add(bBody, bNeck, bFoil, bLabel);
        }

        // Brass countertop stemware rack with 3 crystal wine glasses on right side
        const rackBase = new THREE.Mesh(this.box(0.56, 0.025, 0.18), this.brassMat);
        rackBase.position.set(0.42, 1.072, 0.14);
        inner.add(rackBase);
        for (const gx of [0.24, 0.42, 0.6]) {
          const gFoot = new THREE.Mesh(this.cyl(0.026, 0.026, 0.008, 8), this.glassMat);
          gFoot.position.set(gx, 1.088, 0.14);
          const gStem = new THREE.Mesh(this.cyl(0.006, 0.006, 0.052, 6), this.glassMat);
          gStem.position.set(gx, 1.118, 0.14);
          const gBowl = new THREE.Mesh(this.cyl(0.03, 0.018, 0.068, 8), this.glassMat);
          gBowl.position.set(gx, 1.175, 0.14);
          inner.add(gFoot, gStem, gBowl);
        }
        break;
      }

      case 'kitchen_pass': {
        // Michelin Chef's Hot Pass Counter & Overhead Brass Heat-Lamp Gantry (w = 1, d = 2 spanning Z)
        // Recessed dark toe-kick plinth
        const plinth = new THREE.Mesh(this.box(w - 0.18, 0.1, d - 0.14), this.castIronMat);
        plinth.position.y = 0.05;
        // Subway-tile base counter framed by dark mahogany pilasters & stainless plate-warmer side
        const base = new THREE.Mesh(this.box(w - 0.12, 0.78, d - 0.08), this.subwayMat);
        base.position.y = 0.49;
        base.castShadow = true;
        base.receiveShadow = true;
        inner.add(plinth, base);
        for (const [px, pz] of [
          [-w / 2 + 0.06, -d / 2 + 0.06],
          [w / 2 - 0.06, -d / 2 + 0.06],
          [-w / 2 + 0.06, d / 2 - 0.06],
          [w / 2 - 0.06, d / 2 - 0.06],
        ]) {
          const pilaster = new THREE.Mesh(this.box(0.08, 0.82, 0.08), this.mahoganyMat);
          pilaster.position.set(px, 0.47, pz);
          inner.add(pilaster);
        }
        // Stainless plate-warmer sliding doors recessed on the +X kitchen side
        for (const dz of [-0.42, 0.42]) {
          const warmDoor = new THREE.Mesh(this.box(0.03, 0.62, 0.76), this.steelMat);
          warmDoor.position.set(w / 2 - 0.05, 0.49, dz);
          const pull = new THREE.Mesh(this.box(0.04, 0.22, 0.025), this.darkSteelMat);
          pull.position.set(w / 2 - 0.03, 0.5, dz > 0 ? 0.12 : -0.12);
          inner.add(warmDoor, pull);
        }

        // Brushed stainless serving deck with warm walnut framing trim
        const topTrim = new THREE.Mesh(this.box(w + 0.06, 0.075, d + 0.02), this.woodMat);
        topTrim.position.y = 0.915;
        topTrim.castShadow = true;
        topTrim.receiveShadow = true;
        const steelDeck = new THREE.Mesh(this.box(w - 0.08, 0.022, d - 0.12), this.steelMat);
        steelDeck.position.y = 0.955;
        steelDeck.receiveShadow = true;
        inner.add(topTrim, steelDeck);

        // Plated gourmet dishes + polished chrome cloche dome + brass service call bell on the pass!
        // 1) Silver cloche covered dish
        const plate1 = new THREE.Mesh(this.cyl(0.17, 0.14, 0.02), this.porcelainMat);
        plate1.position.set(0, 0.975, -0.34);
        const cloche = new THREE.Mesh(this.cyl(0.08, 0.155, 0.11), this.chromeMat);
        cloche.position.set(0, 1.04, -0.34);
        cloche.castShadow = true;
        const clocheKnob = new THREE.Mesh(this.cyl(0.024, 0.018, 0.03), this.brassMat);
        clocheKnob.position.set(0, 1.11, -0.34);
        // 2) Ready-to-serve plated entree
        const plate2 = new THREE.Mesh(this.cyl(0.165, 0.135, 0.02), this.porcelainMat);
        plate2.position.set(0, 0.975, 0.18);
        const entree = new THREE.Mesh(this.cyl(0.09, 0.1, 0.04), this.butterGoldMat);
        entree.position.set(0, 1.0, 0.18);
        const garnish = new THREE.Mesh(this.cyl(0.04, 0.045, 0.025), this.plantMat);
        garnish.position.set(0.05, 1.02, 0.14);
        // 3) Iconic brass service call bell at front end (+Z)
        const bellBase = new THREE.Mesh(this.cyl(0.075, 0.085, 0.02), this.castIronMat);
        bellBase.position.set(0, 0.975, 0.64);
        const bellDome = new THREE.Mesh(this.cyl(0.04, 0.072, 0.058), this.brassMat);
        bellDome.position.set(0, 1.01, 0.64);
        const bellBtn = new THREE.Mesh(this.cyl(0.016, 0.016, 0.02), this.chromeMat);
        bellBtn.position.set(0, 1.048, 0.64);
        inner.add(plate1, cloche, clocheKnob, plate2, entree, garnish, bellBase, bellDome, bellBtn);

        // Iconic Overhead Brass/Steel Heat-Lamp Gantry Bridge (posts at z = ±0.82 so center stays wide open!)
        for (const gz of [-0.82, 0.82]) {
          for (const gx of [-0.26, 0.26]) {
            const flange = new THREE.Mesh(this.cyl(0.036, 0.042, 0.025), this.brassMat);
            flange.position.set(gx, 0.968, gz);
            const post = new THREE.Mesh(this.cyl(0.02, 0.02, 0.62), this.chromeMat);
            post.position.set(gx, 1.28, gz);
            inner.add(flange, post);
          }
        }
        // Upper stainless plate-holding gantry shelf + stacked porcelain plates + hanging order chits
        const upperShelf = new THREE.Mesh(this.box(0.62, 0.04, d - 0.18), this.steelMat);
        upperShelf.position.y = 1.59;
        upperShelf.castShadow = true;
        const shelfRail = new THREE.Mesh(this.box(0.66, 0.025, d - 0.14), this.brassMat);
        shelfRail.position.y = 1.625;
        inner.add(upperShelf, shelfRail);
        for (let p = 0; p < 5; p++) {
          const topPlate = new THREE.Mesh(this.cyl(0.135, 0.115, 0.018), this.porcelainMat);
          topPlate.position.set(0, 1.62 + p * 0.02, -0.46);
          const secondPlate = new THREE.Mesh(this.cyl(0.12, 0.1, 0.018), this.porcelainMat);
          secondPlate.position.set(0, 1.62 + p * 0.02, 0.44);
          inner.add(topPlate, secondPlate);
        }
        // Brushed chrome magnetic order-ticket grabber rail with tiny white kitchen chits along shelf edge
        const ticketGrabber = new THREE.Mesh(this.box(0.028, 0.036, 0.92), this.chromeMat);
        ticketGrabber.position.set(0.315, 1.57, 0.12);
        inner.add(ticketGrabber);
        for (const tz of [-0.18, -0.02, 0.14, 0.3, 0.46]) {
          const ticket = new THREE.Mesh(this.box(0.01, 0.11, 0.075), this.porcelainMat);
          ticket.position.set(0.315, 1.51, tz);
          inner.add(ticket);
        }
        // Overhead warm LED inspection strip + 3 Conical Copper/Brass Infrared Heat Lamps hanging beneath the gantry shelf
        const lampBar = new THREE.Mesh(this.box(0.05, 0.04, d - 0.42), this.brassMat);
        lampBar.position.y = 1.55;
        const passLedStrip = new THREE.Mesh(this.box(0.055, 0.018, d - 0.38), this.hoodLedMat);
        passLedStrip.position.set(-0.18, 1.56, 0);
        inner.add(lampBar, passLedStrip);
        for (const lz of [-0.46, 0, 0.46]) {
          const cord = new THREE.Mesh(this.cyl(0.012, 0.012, 0.09), this.brassMat);
          cord.position.set(0, 1.5, lz);
          const shade = new THREE.Mesh(this.cyl(0.045, 0.105, 0.095), this.copperMat);
          shade.position.set(0, 1.43, lz);
          const bulb = new THREE.Mesh(this.cyl(0.055, 0.045, 0.026), this.ovenGlowMat);
          bulb.position.set(0, 1.385, lz);
          inner.add(cord, shade, bulb);
        }
        break;
      }

      case 'restroom': {
        // Boutique Bistro Restroom Pavilion: wainscoting, subway tiles, paneled door, brass lever, illuminated M/F plaque & cornice trim (+Z front)
        const maleBlueMat = this.mat(
          'rr_male_blue',
          () => new THREE.MeshStandardMaterial({ color: '#3E82C4', emissive: '#1D4D82', emissiveIntensity: 0.65, roughness: 0.35 })
        );
        const femaleRoseMat = this.mat(
          'rr_female_rose',
          () => new THREE.MeshStandardMaterial({ color: '#D9536A', emissive: '#8A2338', emissiveIntensity: 0.65, roughness: 0.35 })
        );

        // Lower dark-walnut & marble wainscoting plinth (y = 0..0.78) + subway-tiled upper walls (y = 0.78..2.12)
        const baseKick = new THREE.Mesh(this.box(w - 0.06, 0.1, d - 0.06), this.castIronMat);
        baseKick.position.y = 0.05;
        const wainscot = new THREE.Mesh(this.box(w - 0.08, 0.68, d - 0.08), this.woodMat);
        wainscot.position.y = 0.44;
        wainscot.castShadow = true;
        wainscot.receiveShadow = true;
        const chairRail = new THREE.Mesh(this.box(w - 0.04, 0.055, d - 0.04), this.mahoganyMat);
        chairRail.position.y = 0.8;
        const upperBooth = new THREE.Mesh(this.box(w - 0.1, 1.34, d - 0.1), this.subwayMat);
        upperBooth.position.y = 1.48;
        upperBooth.castShadow = true;
        upperBooth.receiveShadow = true;
        inner.add(baseKick, wainscot, chairRail, upperBooth);

        // 4 mahogany corner pilasters framing the pavilion cleanly
        for (const px of [-(w / 2 - 0.055), w / 2 - 0.055]) {
          for (const pz of [-(d / 2 - 0.055), d / 2 - 0.055]) {
            const pil = new THREE.Mesh(this.box(0.095, 2.12, 0.095), this.mahoganyMat);
            pil.position.set(px, 1.06, pz);
            pil.castShadow = true;
            inner.add(pil);
          }
        }

        // Stepped mahogany & brass roof cornice trim + rooftop exhaust louver box
        const corniceLower = new THREE.Mesh(this.box(w - 0.02, 0.08, d - 0.02), this.mahoganyMat);
        corniceLower.position.y = 2.16;
        const corniceBrass = new THREE.Mesh(this.box(w + 0.02, 0.035, d + 0.02), this.brassMat);
        corniceBrass.position.y = 2.215;
        const corniceCap = new THREE.Mesh(this.box(w - 0.08, 0.05, d - 0.08), this.woodMat);
        corniceCap.position.y = 2.25;
        const roofVent = new THREE.Mesh(this.box(0.46, 0.14, 0.36), this.darkSteelMat);
        roofVent.position.set(0, 2.34, -0.08);
        inner.add(corniceLower, corniceBrass, corniceCap, roofVent);

        // Recessed wood-paneled door facing +Z with casing frame, twin raised panels, kickplate & gleaming brass lever handle
        const doorZ = d / 2 - 0.03;
        const doorFrameTop = new THREE.Mesh(this.box(0.92, 0.075, 0.11), this.mahoganyMat);
        doorFrameTop.position.set(0, 1.71, doorZ);
        for (const fx of [-0.43, 0.43]) {
          const jamb = new THREE.Mesh(this.box(0.075, 1.72, 0.11), this.mahoganyMat);
          jamb.position.set(fx, 0.86, doorZ);
          inner.add(jamb);
        }
        const doorLeaf = new THREE.Mesh(this.box(0.78, 1.66, 0.08), this.woodMat);
        doorLeaf.position.set(0, 0.83, doorZ - 0.01);
        const upperPanel = new THREE.Mesh(this.box(0.56, 0.64, 0.03), this.oakMat);
        upperPanel.position.set(0, 1.24, doorZ + 0.028);
        const lowerPanel = new THREE.Mesh(this.box(0.56, 0.56, 0.03), this.oakMat);
        lowerPanel.position.set(0, 0.54, doorZ + 0.028);
        const brassKick = new THREE.Mesh(this.box(0.76, 0.12, 0.02), this.brassMat);
        brassKick.position.set(0, 0.08, doorZ + 0.032);
        // Brass escutcheon & lever handle
        const handlePlate = new THREE.Mesh(this.box(0.045, 0.14, 0.022), this.brassMat);
        handlePlate.position.set(0.3, 0.88, doorZ + 0.04);
        const lever = new THREE.Mesh(this.box(0.11, 0.024, 0.032), this.brassMat);
        lever.position.set(0.26, 0.88, doorZ + 0.064);
        inner.add(doorFrameTop, doorLeaf, upperPanel, lowerPanel, brassKick, handlePlate, lever);

        // Illuminated Male / Female Restroom Plaque Sign mounted above door (+Z)
        const signFrame = new THREE.Mesh(this.box(0.52, 0.2, 0.048), this.brassMat);
        signFrame.position.set(0, 1.92, doorZ + 0.01);
        const signFace = new THREE.Mesh(this.box(0.46, 0.15, 0.052), this.lampBulbMat);
        signFace.position.set(0, 1.92, doorZ + 0.015);
        // Tiny blue & rose figure icons + center divider
        const signDiv = new THREE.Mesh(this.box(0.016, 0.11, 0.016), this.mahoganyMat);
        signDiv.position.set(0, 1.92, doorZ + 0.044);
        const maleIcon = new THREE.Mesh(this.box(0.06, 0.095, 0.016), maleBlueMat);
        maleIcon.position.set(-0.11, 1.915, doorZ + 0.044);
        const femaleIcon = new THREE.Mesh(this.box(0.065, 0.095, 0.016), femaleRoseMat);
        femaleIcon.position.set(0.11, 1.915, doorZ + 0.044);
        inner.add(signFrame, signFace, signDiv, maleIcon, femaleIcon);

        // Warm brass wall sconce beside the door (when width allows)
        if (w >= 1.5) {
          const sconceBack = new THREE.Mesh(this.cyl(0.055, 0.055, 0.026, 10), this.brassMat);
          sconceBack.rotation.x = Math.PI / 2;
          sconceBack.position.set(0.68, 1.48, doorZ + 0.02);
          const sconceShade = new THREE.Mesh(this.cyl(0.042, 0.072, 0.12, 10), this.lampShadeAmber);
          sconceShade.position.set(0.68, 1.54, doorZ + 0.08);
          inner.add(sconceBack, sconceShade);
        }
        break;
      }

      case 'plant_boxwood': {
        const saucerMat = this.reg(new THREE.MeshStandardMaterial({ color: '#7F422B', roughness: 0.78 }));
        const pebbleMat = this.reg(new THREE.MeshStandardMaterial({ color: '#8A837A', roughness: 0.88 }));
        const coreMat = this.reg(new THREE.MeshStandardMaterial({ color: '#1F4B2B', roughness: 0.94 }));

        // Terracotta drainage saucer & tapered ribbed planter
        const saucer = new THREE.Mesh(this.cyl(0.21, 0.18, 0.035), saucerMat);
        saucer.position.y = 0.018;
        saucer.receiveShadow = true;
        inner.add(saucer);

        const pot = new THREE.Mesh(this.cyl(0.24, 0.165, 0.36), this.potMat);
        pot.position.y = 0.21;
        pot.castShadow = true;
        pot.receiveShadow = true;
        inner.add(pot);

        // Decorative ceramic bands
        const band = new THREE.Mesh(this.reg(new THREE.TorusGeometry(0.215, 0.012, 8, 22)), saucerMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 0.27;
        inner.add(band);

        // Hollow rounded ceramic rim (ZERO coplanar overlap with soil!)
        const potRim = new THREE.Mesh(this.reg(new THREE.TorusGeometry(0.244, 0.028, 10, 24)), this.potMat);
        potRim.rotation.x = Math.PI / 2;
        potRim.position.y = 0.388;
        potRim.castShadow = true;
        inner.add(potRim);

        // Recessed organic soil bed well below rim lip (y=0.35 vs rim top 0.416)
        const soil = new THREE.Mesh(this.cyl(0.212, 0.212, 0.024), this.soilMat);
        soil.position.y = 0.35;
        soil.receiveShadow = true;
        inner.add(soil);

        // River pebbles on soil
        for (const [px, pz, pr] of [
          [-0.09, 0.08, 0.024],
          [0.11, -0.05, 0.02],
          [0.05, 0.12, 0.018],
          [-0.12, -0.09, 0.022],
        ]) {
          const pebble = new THREE.Mesh(this.reg(new THREE.SphereGeometry(pr, 7, 6)), pebbleMat);
          pebble.scale.set(1.2, 0.55, 1.0);
          pebble.position.set(px, 0.368, pz);
          inner.add(pebble);
        }

        // Gnarled woody trunk + 4 angled sub-branches
        const trunk = new THREE.Mesh(this.cyl(0.028, 0.048, 0.34), this.barkMat);
        trunk.position.set(0, 0.51, 0);
        trunk.rotation.z = 0.06;
        trunk.castShadow = true;
        inner.add(trunk);

        const branches: Array<[number, number, number, number, number, number]> = [
          [-0.07, 0.69, 0.04, 0.18, 0.48, 0.25],
          [0.08, 0.71, -0.05, 0.19, -0.45, -0.22],
          [0.03, 0.72, 0.08, 0.17, -0.18, 0.46],
          [-0.05, 0.73, -0.07, 0.18, 0.28, -0.42],
        ];
        for (const [bx, by, bz, bh, rz, rx] of branches) {
          const br = new THREE.Mesh(this.cyl(0.012, 0.022, bh), this.barkMat);
          br.position.set(bx, by, bz);
          br.rotation.set(rx, 0, rz);
          br.castShadow = true;
          inner.add(br);
        }

        // Small matte dark inner core so foliage reads dense from any angle
        const innerCore = new THREE.Mesh(this.reg(new THREE.DodecahedronGeometry(0.145, 0)), coreMat);
        innerCore.scale.set(1.05, 0.92, 1.05);
        innerCore.position.set(0, 0.83, 0);
        inner.add(innerCore);

        // 22 angled botanical leaf-spray cards (alpha-cutout natural ficus/boxwood foliage!)
        const leafPlane = this.reg(new THREE.PlaneGeometry(0.34, 0.34));
        const sprays: Array<[number, number, number, number, number, number, number]> = [
          // Lower ring (full bushy skirt)
          [0.16, 0.72, 0.12, 0.95, 0.35, 0.55, 0.2],
          [-0.17, 0.73, 0.11, 0.95, -0.35, -0.65, -0.15],
          [0.15, 0.74, -0.15, 0.95, 0.32, 2.35, 0.18],
          [-0.16, 0.72, -0.14, 0.95, -0.32, -2.25, -0.16],
          [0.0, 0.71, 0.21, 0.9, 0.42, 0.05, 0.08],
          [0.0, 0.73, -0.21, 0.9, -0.42, Math.PI, -0.08],
          [0.22, 0.74, -0.02, 0.92, 0.2, 1.48, 0.32],
          [-0.22, 0.74, 0.02, 0.92, -0.2, -1.52, -0.32],
          // Mid lush crown
          [0.14, 0.86, 0.13, 1.05, 0.28, 0.75, 0.15],
          [-0.15, 0.87, 0.12, 1.05, -0.26, -0.78, -0.18],
          [0.14, 0.88, -0.13, 1.02, 0.24, 2.45, 0.14],
          [-0.14, 0.87, -0.13, 1.02, -0.25, -2.4, -0.16],
          [0.01, 0.86, 0.18, 0.96, 0.36, 0.12, 0.0],
          [-0.01, 0.88, -0.18, 0.96, -0.36, 3.05, 0.0],
          [0.18, 0.89, 0.0, 0.96, 0.15, 1.6, 0.25],
          [-0.18, 0.89, 0.0, 0.96, -0.15, -1.55, -0.25],
          // Upper sunlit shoots
          [0.07, 1.01, 0.06, 0.88, 0.48, 0.6, 0.12],
          [-0.08, 1.02, 0.05, 0.86, -0.45, -0.8, -0.12],
          [0.06, 1.02, -0.08, 0.85, 0.42, 2.2, 0.1],
          [-0.06, 1.01, -0.07, 0.85, -0.44, -2.1, -0.1],
          [0.0, 1.08, 0.0, 0.8, 0.68, 0.3, 0.0],
          [0.0, 1.08, 0.0, 0.8, 0.65, 1.85, 0.0],
        ];
        for (const [sx, sy, sz, sc, rx, ry, rz] of sprays) {
          const card = new THREE.Mesh(leafPlane, this.leafClusterMat);
          card.position.set(sx, sy, sz);
          card.scale.setScalar(sc);
          card.rotation.set(rx, ry, rz);
          card.castShadow = true;
          inner.add(card);
        }
        break;
      }

      case 'lamp_floor': {
        // Vintage Brass & Walnut Bistro Floor Lamp with weighted stepped base, turned knops, pleated amber shade, glowing inner bulb & pull chain
        const baseStep = new THREE.Mesh(this.cyl(0.21, 0.24, 0.045, 12), this.marbleMat);
        baseStep.position.y = 0.023;
        baseStep.receiveShadow = true;
        const baseCrown = new THREE.Mesh(this.cyl(0.11, 0.19, 0.055, 12), this.brassMat);
        baseCrown.position.y = 0.072;
        const lowerShaft = new THREE.Mesh(this.cyl(0.032, 0.042, 0.62, 10), this.mahoganyMat);
        lowerShaft.position.y = 0.4;
        lowerShaft.castShadow = true;
        const midKnop = new THREE.Mesh(this.sph(0.056, 10, 8), this.brassMat);
        midKnop.scale.set(1, 0.72, 1);
        midKnop.position.y = 0.72;
        const upperPole = new THREE.Mesh(this.cyl(0.024, 0.03, 0.96, 10), this.brassMat);
        upperPole.position.y = 1.22;
        upperPole.castShadow = true;
        const neckCollar = new THREE.Mesh(this.cyl(0.048, 0.036, 0.055, 10), this.brassMat);
        neckCollar.position.y = 1.66;
        // Glowing inner warm bulb + pleated/banded translucent amber lampshade + top/bottom brass trim rings
        const bulb = new THREE.Mesh(this.sph(0.068, 8, 6), this.lampBulbMat);
        bulb.position.y = 1.8;
        const shade = new THREE.Mesh(this.cyl(0.17, 0.285, 0.36, 12), this.lampShadeAmber);
        shade.position.y = 1.86;
        const topRing = new THREE.Mesh(this.torus(0.172, 0.013, 6, 12), this.brassMat);
        topRing.rotation.x = Math.PI / 2;
        topRing.position.y = 2.04;
        const botRing = new THREE.Mesh(this.torus(0.286, 0.014, 6, 12), this.brassMat);
        botRing.rotation.x = Math.PI / 2;
        botRing.position.y = 1.68;
        const finial = new THREE.Mesh(this.sph(0.03, 8, 6), this.brassMat);
        finial.position.y = 2.08;
        // Delicate vertical brass pull-chain hanging beneath shade
        const chain = new THREE.Mesh(this.cyl(0.005, 0.005, 0.16, 6), this.brassMat);
        chain.position.set(0.075, 1.6, 0.04);
        const pullDrop = new THREE.Mesh(this.sph(0.014, 6, 6), this.brassMat);
        pullDrop.position.set(0.075, 1.515, 0.04);
        inner.add(baseStep, baseCrown, lowerShaft, midKnop, upperPole, neckCollar, bulb, shade, topRing, botRing, finial, chain, pullDrop);
        break;
      }

      case 'painting_easel':
      case 'painting_starry_night':
      case 'painting_mona_lisa':
      case 'painting_pearl_earring':
      case 'painting_water_lilies':
      case 'painting_great_wave':
      case 'painting_sunflowers':
      case 'painting_louvre_masterpiece':
      case 'art_the_scream':
      case 'art_vangogh_bedroom':
      case 'art_persistence_memory':
      case 'art_the_kiss':
      case 'art_nighthawks':
      case 'art_cafe_terrace':
      case 'art_birth_of_venus':
      case 'art_creation_of_adam':
      case 'art_qingming_scroll':
      case 'art_night_watch':
      case 'art_grande_jatte':
      case 'art_arnolfini_portrait': {
        const art = this.masterpieceMats.get(item.type as MasterpieceType);
        const isWide = w >= 2;
        const canvasW = isWide ? 1.56 : 0.76;
        const canvasH = isWide ? 0.96 : 0.94;
        const tilt = -0.09;

        // Pick varied museum frame finish per artwork era/style
        const isScroll = item.type === 'art_qingming_scroll';
        const isEbony =
          item.type === 'art_the_scream' ||
          item.type === 'art_nighthawks' ||
          item.type === 'art_persistence_memory';
        const isWalnut =
          item.type === 'art_vangogh_bedroom' ||
          item.type === 'art_grande_jatte' ||
          item.type === 'art_arnolfini_portrait' ||
          item.type === 'art_night_watch';
        const frameOuterMat = isScroll
          ? this.hinokiMat
          : isEbony
            ? this.castIronMat
            : isWalnut
              ? this.woodMat
              : this.brassMat;
        const frameSlipMat = isScroll
          ? this.mahoganyMat
          : isEbony
            ? this.chromeMat
            : isWalnut
              ? this.brassMat
              : this.marbleMat;
        const rosetteMat = isScroll ? this.mahoganyMat : isEbony ? this.brassMat : this.brassMat;

        // Stepped museum walnut/hinoki pedestal base
        const plinthLow = new THREE.Mesh(
          this.box(isWide ? 1.78 : 0.84, 0.12, 0.48),
          isScroll ? this.woodMat : this.mahoganyMat
        );
        plinthLow.position.set(0, 0.06, -0.05);
        plinthLow.castShadow = true;
        plinthLow.receiveShadow = true;
        inner.add(plinthLow);
        const plinth = new THREE.Mesh(
          this.box(isWide ? 1.66 : 0.74, 0.14, 0.4),
          isScroll ? this.hinokiMat : this.woodMat
        );
        plinth.position.set(0, 0.18, -0.05);
        plinth.castShadow = true;
        inner.add(plinth);
        const plinthTrim = new THREE.Mesh(this.box(isWide ? 1.7 : 0.78, 0.035, 0.43), this.brassMat);
        plinthTrim.position.set(0, 0.25, -0.05);
        inner.add(plinthTrim);

        // Sleek twin gallery easel uprights + rear A-frame support leg + horizontal easel ledge & wooden peg pins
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
          // Wooden support peg pins along easel upright
          const peg = new THREE.Mesh(this.cyl(0.014, 0.014, 0.08, 6), this.brassMat);
          peg.rotation.x = Math.PI / 2;
          peg.position.set(px, 0.61, 0.01);
          inner.add(peg);
        }
        const easelLedge = new THREE.Mesh(this.box(canvasW + 0.22, 0.055, 0.14), this.mahoganyMat);
        easelLedge.position.set(0, 0.64, 0.04);
        easelLedge.castShadow = true;
        const easelBrace = new THREE.Mesh(this.box(isWide ? 1.24 : 0.56, 0.045, 0.045), this.woodMat);
        easelBrace.position.set(0, 0.44, -0.15);
        inner.add(easelLedge, easelBrace);

        // Group for tilted museum frame + recessed canvas
        const frameGroup = new THREE.Group();
        frameGroup.position.set(0, 1.2, 0.02);
        frameGroup.rotation.x = tilt;

        // Dark backing board
        const backing = new THREE.Mesh(this.box(canvasW + 0.16, canvasH + 0.16, 0.04), this.mahoganyMat);
        backing.position.z = -0.025;
        backing.castShadow = true;
        frameGroup.add(backing);

        // 4-piece stepped museum outer moulding rails (recesses canvas realistically!)
        const mThick = isScroll ? 0.068 : 0.085;
        const mDepth = 0.075;
        const topRail = new THREE.Mesh(this.box(canvasW + mThick * 2, mThick, mDepth), frameOuterMat);
        topRail.position.set(0, canvasH / 2 + mThick / 2, 0.015);
        const botRail = new THREE.Mesh(this.box(canvasW + mThick * 2, mThick, mDepth), frameOuterMat);
        botRail.position.set(0, -(canvasH / 2 + mThick / 2), 0.015);
        const leftRail = new THREE.Mesh(this.box(mThick, canvasH, mDepth), frameOuterMat);
        leftRail.position.set(-(canvasW / 2 + mThick / 2), 0, 0.015);
        const rightRail = new THREE.Mesh(this.box(mThick, canvasH, mDepth), frameOuterMat);
        rightRail.position.set(canvasW / 2 + mThick / 2, 0, 0.015);
        frameGroup.add(topRail, botRail, leftRail, rightRail);

        // Inner matte/fillet slip border
        const slipW = 0.028;
        const slipTop = new THREE.Mesh(this.box(canvasW + slipW * 2, slipW, 0.03), frameSlipMat);
        slipTop.position.set(0, canvasH / 2 + slipW / 2, 0.012);
        const slipBot = new THREE.Mesh(this.box(canvasW + slipW * 2, slipW, 0.03), frameSlipMat);
        slipBot.position.set(0, -(canvasH / 2 + slipW / 2), 0.012);
        const slipL = new THREE.Mesh(this.box(slipW, canvasH, 0.03), frameSlipMat);
        slipL.position.set(-(canvasW / 2 + slipW / 2), 0, 0.012);
        const slipR = new THREE.Mesh(this.box(slipW, canvasH, 0.03), frameSlipMat);
        slipR.position.set(canvasW / 2 + slipW / 2, 0, 0.012);
        frameGroup.add(slipTop, slipBot, slipL, slipR);

        if (isScroll) {
          // Traditional handscroll mahogany roller dowels & brass end-caps flanking the Qingming scroll!
          for (const sx of [-(canvasW / 2 + mThick + 0.02), canvasW / 2 + mThick + 0.02]) {
            const roller = new THREE.Mesh(this.cyl(0.036, 0.036, canvasH + mThick * 2 + 0.14, 10), this.mahoganyMat);
            roller.position.set(sx, 0, 0.02);
            const capTop = new THREE.Mesh(this.cyl(0.04, 0.04, 0.045, 10), this.brassMat);
            capTop.position.set(sx, canvasH / 2 + mThick + 0.08, 0.02);
            const capBot = new THREE.Mesh(this.cyl(0.04, 0.04, 0.045, 10), this.brassMat);
            capBot.position.set(sx, -(canvasH / 2 + mThick + 0.08), 0.02);
            frameGroup.add(roller, capTop, capBot);
          }
        } else {
          // 4 corner museum baroque rosettes
          for (const [cx, cy] of [
            [-canvasW / 2 - mThick / 2, canvasH / 2 + mThick / 2],
            [canvasW / 2 + mThick / 2, canvasH / 2 + mThick / 2],
            [-canvasW / 2 - mThick / 2, -canvasH / 2 - mThick / 2],
            [canvasW / 2 + mThick / 2, -canvasH / 2 - mThick / 2],
          ]) {
            const ros = new THREE.Mesh(this.box(mThick + 0.025, mThick + 0.025, mDepth + 0.015), rosetteMat);
            ros.position.set(cx, cy, 0.02);
            frameGroup.add(ros);
          }
        }

        // High-res museum oil canvas facing +Z cleanly recessed inside frame (cached PlaneGeometry!)
        const artMesh = new THREE.Mesh(
          this.plane(canvasW, canvasH),
          art ? art.mat : this.clothMats.ivory
        );
        artMesh.position.set(0, 0, 0.008);
        frameGroup.add(artMesh);

        // Museum arched brass picture light over the top moulding with warm hoodLedMat glow bar
        const lampStem = new THREE.Mesh(this.box(0.04, 0.04, 0.22), this.brassMat);
        lampStem.position.set(0, canvasH / 2 + mThick + 0.03, 0.09);
        const lampHood = new THREE.Mesh(this.cyl(0.03, 0.038, isWide ? 0.56 : 0.34, 10), this.brassMat);
        lampHood.rotation.z = Math.PI / 2;
        lampHood.position.set(0, canvasH / 2 + mThick + 0.02, 0.2);
        const lampGlow = new THREE.Mesh(this.box(isWide ? 0.48 : 0.28, 0.022, 0.035), this.hoodLedMat);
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
        const ped = new THREE.Mesh(this.cyl(0.24, 0.27, 0.68, 12), this.marbleMat);
        ped.position.y = 0.44;
        ped.castShadow = true;
        ped.receiveShadow = true;
        inner.add(ped);
        const cap = new THREE.Mesh(this.box(0.56, 0.07, 0.56), this.marbleMat);
        cap.position.y = 0.81;
        inner.add(cap);
        const brassRing = new THREE.Mesh(this.cyl(0.14, 0.16, 0.05, 10), this.brassMat);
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
        const neck = new THREE.Mesh(this.cyl(0.08, 0.095, 0.14, 10), this.marbleMat);
        neck.position.y = 1.3;
        inner.add(neck);
        const head = new THREE.Mesh(this.sph(0.15, 12, 10), this.marbleMat);
        head.scale.set(0.92, 1.12, 0.96);
        head.position.y = 1.48;
        head.castShadow = true;
        inner.add(head);
        const laurel = new THREE.Mesh(this.torus(0.145, 0.022, 6, 12), this.brassMat);
        laurel.rotation.x = Math.PI / 2 - 0.18;
        laurel.position.set(0, 1.54, 0);
        inner.add(laurel);
        break;
      }

      case 'jukebox': {
        // Vintage Wurlitzer 1015 Classic Jukebox: mahogany cabinet, arched neon glow tubes, vinyl window, song-card deck & chrome speaker louvers (+Z front)
        const plinth = new THREE.Mesh(this.box(0.76, 0.1, 0.56), this.castIronMat);
        plinth.position.y = 0.05;
        const kickBrass = new THREE.Mesh(this.box(0.74, 0.04, 0.54), this.brassMat);
        kickBrass.position.y = 0.11;
        const body = new THREE.Mesh(this.box(0.72, 1.08, 0.5), this.mahoganyMat);
        body.position.y = 0.66;
        body.castShadow = true;
        body.receiveShadow = true;
        // Arched cathedral crown cabinet + glowing amber neon arch rim
        const archCore = new THREE.Mesh(this.cyl(0.355, 0.355, 0.48, 12), this.mahoganyMat);
        archCore.rotation.x = Math.PI / 2;
        archCore.position.set(0, 1.2, 0);
        const neonArch = new THREE.Mesh(this.torus(0.33, 0.03, 6, 14), this.lampShadeAmber);
        neonArch.position.set(0, 1.2, 0.24);
        inner.add(plinth, kickBrass, body, archCore, neonArch);

        // Twin vertical bubble neon pilasters flanking front (+Z)
        for (const sx of [-0.33, 0.33]) {
          const pilTube = new THREE.Mesh(this.cyl(0.032, 0.032, 1.04, 8), this.hkNeonPinkMat);
          pilTube.position.set(sx, 0.68, 0.245);
          const pilCollarTop = new THREE.Mesh(this.cyl(0.042, 0.042, 0.045, 8), this.chromeMat);
          pilCollarTop.position.set(sx, 1.19, 0.245);
          const pilCollarBot = new THREE.Mesh(this.cyl(0.042, 0.042, 0.045, 8), this.chromeMat);
          pilCollarBot.position.set(sx, 0.16, 0.245);
          inner.add(pilTube, pilCollarTop, pilCollarBot);
        }

        // Upper glass vinyl-turntable window + miniature spinning 45rpm record
        const vinylBg = new THREE.Mesh(this.box(0.46, 0.32, 0.04), this.castIronMat);
        vinylBg.position.set(0, 1.18, 0.235);
        const record = new THREE.Mesh(this.cyl(0.11, 0.11, 0.016, 12), this.castIronMat);
        record.rotation.x = Math.PI / 2;
        record.position.set(0, 1.17, 0.262);
        const recLabel = new THREE.Mesh(this.cyl(0.042, 0.042, 0.019, 10), this.enamelRedMat);
        recLabel.rotation.x = Math.PI / 2;
        recLabel.position.set(0, 1.17, 0.262);
        const vinylGlass = new THREE.Mesh(this.box(0.46, 0.32, 0.016), this.glassMat);
        vinylGlass.position.set(0, 1.18, 0.275);
        inner.add(vinylBg, record, recLabel, vinylGlass);

        // Illuminated song-title card strip + push-button chrome selector deck
        const titleStrip = new THREE.Mesh(this.box(0.48, 0.12, 0.04), this.lampBulbMat);
        titleStrip.position.set(0, 0.9, 0.25);
        const btnDeck = new THREE.Mesh(this.box(0.5, 0.075, 0.065), this.chromeMat);
        btnDeck.position.set(0, 0.8, 0.265);
        inner.add(titleStrip, btnDeck);

        // Lower crimson acoustic speaker cloth + vertical chrome Art-Deco speaker louvers
        const speakerCloth = new THREE.Mesh(this.box(0.46, 0.5, 0.03), this.clothMats.burgundy);
        speakerCloth.position.set(0, 0.48, 0.245);
        inner.add(speakerCloth);
        for (let gi = -2; gi <= 2; gi++) {
          const rib = new THREE.Mesh(this.box(0.022, 0.48, 0.038), this.chromeMat);
          rib.position.set(gi * 0.085, 0.48, 0.262);
          inner.add(rib);
        }
        const grilleFrame = new THREE.Mesh(this.box(0.5, 0.032, 0.046), this.brassMat);
        grilleFrame.position.set(0, 0.225, 0.26);
        inner.add(grilleFrame);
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
        // High-Craft Bistro Queue Waiting Settee with turned legs, brass ferrules, tufted velvet backrest channels & scrolled armrests (+Z front)
        const base = new THREE.Mesh(this.box(w - 0.16, 0.11, 0.56), this.woodMat);
        base.position.y = 0.34;
        base.castShadow = true;
        const apronTrim = new THREE.Mesh(this.box(w - 0.14, 0.025, 0.58), this.brassMat);
        apronTrim.position.y = 0.295;
        inner.add(base, apronTrim);

        for (const lx of [-(w / 2 - 0.18), w / 2 - 0.18]) {
          for (const lz of [-0.22, 0.22]) {
            const ferrule = new THREE.Mesh(this.cyl(0.024, 0.022, 0.06, 8), this.brassMat);
            ferrule.position.set(lx, 0.03, lz);
            const leg = new THREE.Mesh(this.cyl(0.036, 0.025, 0.27, 8), this.woodMat);
            leg.position.set(lx, 0.19, lz);
            leg.castShadow = true;
            inner.add(ferrule, leg);
          }
          // Framed mahogany armrest with rounded scroll top rail
          const arm = new THREE.Mesh(this.box(0.095, 0.25, 0.58), this.mahoganyMat);
          arm.position.set(lx, 0.52, 0);
          arm.castShadow = true;
          const armScroll = new THREE.Mesh(this.cyl(0.052, 0.052, 0.58, 10), this.woodMat);
          armScroll.rotation.x = Math.PI / 2;
          armScroll.position.set(lx, 0.65, 0);
          inner.add(arm, armScroll);
        }

        // Plump seat cushion with subtle welt trim + 4-channel tufted leather backrest
        const cushion = new THREE.Mesh(this.box(w - 0.26, 0.13, 0.5), this.leatherMat);
        cushion.position.set(0, 0.455, 0.02);
        cushion.castShadow = true;
        cushion.receiveShadow = true;
        const backFrame = new THREE.Mesh(this.box(w - 0.22, 0.48, 0.075), this.mahoganyMat);
        backFrame.position.set(0, 0.72, -0.245);
        backFrame.castShadow = true;
        const backCrest = new THREE.Mesh(this.box(w - 0.2, 0.045, 0.11), this.brassMat);
        backCrest.position.set(0, 0.96, -0.225);
        inner.add(cushion, backFrame, backCrest);

        const channels = Math.max(3, Math.round(w * 2));
        const chanW = (w - 0.34) / channels;
        for (let ci = 0; ci < channels; ci++) {
          const cx = -((w - 0.34) / 2) + chanW * (ci + 0.5);
          const bolster = new THREE.Mesh(this.box(chanW - 0.025, 0.42, 0.085), this.leatherMat);
          bolster.position.set(cx, 0.72, -0.195);
          const tuftBtn = new THREE.Mesh(this.sph(0.015, 6, 6), this.brassMat);
          tuftBtn.position.set(cx, 0.74, -0.148);
          inner.add(bolster, tuftBtn);
        }

        // Brass-framed newspaper & gourmet magazine rack tucked cleanly on the right end
        const rackX = w / 2 - 0.07;
        const rackFrame = new THREE.Mesh(this.box(0.09, 0.32, 0.38), this.brassMat);
        rackFrame.position.set(rackX, 0.36, 0.04);
        const rackPocket = new THREE.Mesh(this.box(0.07, 0.24, 0.34), this.woodMat);
        rackPocket.position.set(rackX + 0.015, 0.35, 0.04);
        const magColors = [0xd85545, 0x3b6fa0, 0xe8b84b];
        for (let mi = 0; mi < 3; mi++) {
          const magMat = this.mat(`bench_mag_${mi}`, () => new THREE.MeshStandardMaterial({ color: magColors[mi], roughness: 0.55 }));
          const mag = new THREE.Mesh(this.box(0.022, 0.22, 0.14), magMat);
          mag.position.set(rackX + 0.02, 0.44 + mi * 0.015, -0.07 + mi * 0.11);
          mag.rotation.z = -0.12;
          inner.add(mag);
        }
        inner.add(rackFrame, rackPocket);
        break;
      }

      case 'trash_bin': {
        // High-Craft Brushed Stainless & Brass Sensor Hygiene Bin with rubber bumper base, swing flap & status LED
        const bumper = new THREE.Mesh(this.cyl(0.225, 0.235, 0.055, 12), this.castIronMat);
        bumper.position.y = 0.028;
        const body = new THREE.Mesh(this.cyl(0.235, 0.205, 0.68, 12), this.steelMat);
        body.position.y = 0.385;
        body.castShadow = true;
        body.receiveShadow = true;
        const midBand = new THREE.Mesh(this.torus(0.222, 0.009, 6, 12), this.darkSteelMat);
        midBand.rotation.x = Math.PI / 2;
        midBand.position.y = 0.38;
        const ring = new THREE.Mesh(this.cyl(0.252, 0.252, 0.072, 12), this.brassMat);
        ring.position.y = 0.735;
        const dome = new THREE.Mesh(this.sph(0.228, 12, 8), this.steelMat);
        dome.scale.set(1, 0.62, 1);
        dome.position.y = 0.76;
        // Hinged dark stainless push-flap mouth (+Z) + green IR sensor bezel
        const flapBezel = new THREE.Mesh(this.box(0.24, 0.12, 0.05), this.castIronMat);
        flapBezel.position.set(0, 0.82, 0.185);
        flapBezel.rotation.x = -0.35;
        const flapDoor = new THREE.Mesh(this.box(0.2, 0.088, 0.042), this.chromeMat);
        flapDoor.position.set(0, 0.82, 0.195);
        flapDoor.rotation.x = -0.35;
        const sensorBezel = new THREE.Mesh(this.box(0.11, 0.044, 0.028), this.castIronMat);
        sensorBezel.position.set(0, 0.735, 0.245);
        const sensor = new THREE.Mesh(this.box(0.075, 0.024, 0.03), this.lampShadeGreen);
        sensor.position.set(0, 0.735, 0.252);
        inner.add(bumper, body, midBand, ring, dome, flapBezel, flapDoor, sensorBezel, sensor);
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
        // High-Craft Vintage Brass-Trimmed Standing Climate Control Tower (+Z front)
        const plinth = new THREE.Mesh(this.box(0.68, 0.1, 0.5), this.castIronMat);
        plinth.position.y = 0.05;
        const body = new THREE.Mesh(this.box(0.62, 1.48, 0.44), this.marbleMat);
        body.position.y = 0.84;
        body.castShadow = true;
        body.receiveShadow = true;
        const trimTop = new THREE.Mesh(this.box(0.66, 0.065, 0.48), this.brassMat);
        trimTop.position.y = 1.6;
        const crownCap = new THREE.Mesh(this.box(0.58, 0.04, 0.4), this.woodMat);
        crownCap.position.y = 1.65;
        inner.add(plinth, body, trimTop, crownCap);

        // Vertical brass corner trim strips
        for (const cx of [-0.305, 0.305]) {
          const strip = new THREE.Mesh(this.box(0.025, 1.48, 0.025), this.brassMat);
          strip.position.set(cx, 0.84, 0.215);
          inner.add(strip);
        }
        // Recessed upper cool-air discharge louver bay (+Z)
        const ventWell = new THREE.Mesh(this.box(0.48, 0.54, 0.03), this.castIronMat);
        ventWell.position.set(0, 1.24, 0.212);
        inner.add(ventWell);
        for (let vy = 1.02; vy <= 1.46; vy += 0.088) {
          const vent = new THREE.Mesh(this.box(0.44, 0.026, 0.04), this.chromeMat);
          vent.position.set(0, vy, 0.222);
          vent.rotation.x = 0.24;
          inner.add(vent);
        }
        // Control console bezel with illuminated cyan temp LED + brass rotary thermostat dial
        const ctrlBezel = new THREE.Mesh(this.box(0.46, 0.16, 0.032), this.darkSteelMat);
        ctrlBezel.position.set(0, 0.82, 0.218);
        const tempLed = new THREE.Mesh(this.box(0.18, 0.07, 0.025), this.blueFlameMat);
        tempLed.position.set(-0.08, 0.82, 0.228);
        const dialRim = new THREE.Mesh(this.cyl(0.042, 0.042, 0.028, 10), this.brassMat);
        dialRim.rotation.x = Math.PI / 2;
        dialRim.position.set(0.12, 0.82, 0.23);
        const dialFace = new THREE.Mesh(this.cyl(0.032, 0.032, 0.03, 10), this.porcelainMat);
        dialFace.rotation.x = Math.PI / 2;
        dialFace.position.set(0.12, 0.82, 0.232);
        // Lower intake filter grille
        const lowWell = new THREE.Mesh(this.box(0.46, 0.42, 0.026), this.darkSteelMat);
        lowWell.position.set(0, 0.4, 0.212);
        inner.add(ctrlBezel, tempLed, dialRim, dialFace, lowWell);
        for (let ly = 0.25; ly <= 0.55; ly += 0.075) {
          const slat = new THREE.Mesh(this.box(0.42, 0.018, 0.032), this.steelMat);
          slat.position.set(0, ly, 0.22);
          inner.add(slat);
        }
        break;
      }

      case 'aquarium_display': {
        // Luxury glowing 3D tropical coral reef aquarium with swimming fish & rising bubbles!
        const stand = new THREE.Mesh(this.box(w - 0.1, 0.68, 0.64), this.mahoganyMat);
        stand.position.y = 0.34;
        stand.castShadow = true;
        stand.receiveShadow = true;
        inner.add(stand);
        // Cabinet recessed panel doors + brass handles
        for (const dx of [-0.42, 0.42]) {
          const panel = new THREE.Mesh(this.box(0.68, 0.48, 0.03), this.woodMat);
          panel.position.set(dx, 0.34, 0.325);
          inner.add(panel);
          const pull = new THREE.Mesh(this.cyl(0.014, 0.014, 0.12), this.brassMat);
          pull.position.set(dx > 0 ? dx - 0.24 : dx + 0.24, 0.36, 0.35);
          inner.add(pull);
        }
        const brassMid = new THREE.Mesh(this.box(w - 0.06, 0.055, 0.68), this.brassMat);
        brassMid.position.y = 0.705;
        inner.add(brassMid);

        // Deep-sea illuminated rear backdrop panel (rich cobalt-teal gradient without flat fake fish)
        const deepWaterMat = this.reg(
          new THREE.MeshStandardMaterial({
            color: '#0E4C6B',
            emissive: '#146B8E',
            emissiveIntensity: 0.65,
            roughness: 0.22,
          })
        );
        const backPanel = new THREE.Mesh(this.box(w - 0.16, 0.88, 0.04), deepWaterMat);
        backPanel.position.set(0, 1.18, -0.25);
        inner.add(backPanel);

        // White coral sandbed floor inside tank
        const sandMat = this.reg(new THREE.MeshStandardMaterial({ color: '#DFD0AC', roughness: 0.92 }));
        const sandBed = new THREE.Mesh(this.box(w - 0.18, 0.09, 0.48), sandMat);
        sandBed.position.set(0, 0.78, 0);
        inner.add(sandBed);

        // 3D Live Rock & Branching Reef Corals + Swaying Kelp Blades
        const coralCols = ['#EC6A5E', '#F39B6D', '#D96B9B', '#8872D8'];
        const rockPositions: Array<[number, number, number]> = [
          [-0.55, 0.86, -0.08],
          [0.05, 0.85, -0.1],
          [0.54, 0.87, -0.06],
        ];
        rockPositions.forEach(([rx, ry, rz], idx) => {
          const rock = new THREE.Mesh(this.reg(new THREE.DodecahedronGeometry(0.14, 1)), this.graniteMat);
          rock.scale.set(1.3, 0.72, 0.95);
          rock.position.set(rx, ry, rz);
          inner.add(rock);
          const cMat = this.reg(
            new THREE.MeshStandardMaterial({
              color: coralCols[idx % coralCols.length],
              emissive: coralCols[idx % coralCols.length],
              emissiveIntensity: 0.16,
              roughness: 0.65,
            })
          );
          for (let b = 0; b < 3; b++) {
            const branch = new THREE.Mesh(this.cyl(0.025, 0.014, 0.22 + b * 0.05), cMat);
            branch.position.set(rx + (b - 1) * 0.09, ry + 0.14, rz + (b === 1 ? 0.05 : -0.03));
            branch.rotation.z = (b - 1) * 0.35;
            inner.add(branch);
          }
        });
        const kelpMat = this.reg(new THREE.MeshStandardMaterial({ color: '#278E68', roughness: 0.62 }));
        for (const [kx, kz, kh] of [
          [-0.72, -0.12, 0.56],
          [-0.64, -0.06, 0.44],
          [0.68, -0.12, 0.52],
          [0.74, -0.04, 0.4],
        ]) {
          const blade = new THREE.Mesh(this.box(0.045, kh, 0.015), kelpMat);
          blade.position.set(kx, 0.8 + kh * 0.5, kz);
          blade.rotation.z = Math.sin(kx * 8) * 0.12;
          inner.add(blade);
        }

        // 4 Sculpted 3D Tropical Fish swimming smoothly inside the tank!
        const fishConfigs: Array<[number, number, number, number, string, string]> = [
          [1.26, 0.06, 0.58, 0.65, '#FF7B29', '#FFF8F0'], // Clownfish
          [1.12, -0.06, 0.52, 0.52, '#2B7DE9', '#FFD94A'], // Blue Tang
          [1.36, -0.02, 0.46, 0.78, '#FFD447', '#FFFFFF'], // Yellow Tang
          [1.02, 0.1, 0.42, 0.6, '#FF5D7A', '#FFE7EE'], // Coral Beauty
        ];
        fishConfigs.forEach(([fy, fz, span, spd, bodyCol, accentCol], i) => {
          const fish = this.buildTropicalFish(bodyCol, accentCol);
          fish.position.set(0, fy, fz);
          fish.userData = {
            animType: 'aqua_fish',
            baseY: fy,
            spanX: span,
            speed: spd,
            phase: i * 1.65,
          };
          inner.add(fish);
        });

        // Translucent rising air bubbles
        const bubbleMat = this.reg(
          new THREE.MeshPhysicalMaterial({
            color: '#E6FCFF',
            emissive: '#9EF2FF',
            emissiveIntensity: 0.4,
            roughness: 0.05,
            transparent: true,
            opacity: 0.65,
          })
        );
        for (let bi = 0; bi < 6; bi++) {
          const bub = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.018 + (bi % 2) * 0.008, 8, 8)), bubbleMat);
          bub.position.set(-0.62 + (bi % 3) * 0.05 + (bi >= 3 ? 1.24 : 0), 0.9, -0.14);
          bub.userData = { animType: 'aqua_bubble', minY: 0.84, maxY: 1.54, phase: bi * 0.17 };
          inner.add(bub);
        }

        // Translucent water volume + rippling water top plane + crystal glass walls
        const waterTop = new THREE.Mesh(this.box(w - 0.18, 0.025, 0.5), this.waterSurfaceMat);
        waterTop.position.set(0, 1.56, 0);
        inner.add(waterTop);

        const waterTintMat = this.reg(
          new THREE.MeshPhysicalMaterial({
            color: '#4CD6EB',
            roughness: 0.06,
            metalness: 0.04,
            transparent: true,
            opacity: 0.18,
            depthWrite: false,
          })
        );
        const waterVol = new THREE.Mesh(this.box(w - 0.16, 0.84, 0.52), waterTintMat);
        waterVol.position.y = 1.18;
        inner.add(waterVol);

        const tankGlass = new THREE.Mesh(this.box(w - 0.12, 0.92, 0.58), this.glassMat);
        tankGlass.position.y = 1.18;
        inner.add(tankGlass);

        // Slim brass vertical corner mullions + LED canopy light strip
        for (const cx of [-(w - 0.12) / 2, (w - 0.12) / 2]) {
          for (const cz of [-0.29, 0.29]) {
            const mullion = new THREE.Mesh(this.box(0.032, 0.92, 0.032), this.brassMat);
            mullion.position.set(cx, 1.18, cz);
            inner.add(mullion);
          }
        }
        const ledBar = new THREE.Mesh(
          this.box(w - 0.26, 0.025, 0.12),
          this.reg(
            new THREE.MeshStandardMaterial({
              color: '#E5FCFF',
              emissive: '#7CEEFF',
              emissiveIntensity: 2.0,
            })
          )
        );
        ledBar.position.set(0, 1.62, 0);
        inner.add(ledBar);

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
        const cherryBarkMat = this.reg(
          new THREE.MeshStandardMaterial({
            color: '#3B2320',
            roughness: 0.88,
            metalness: 0.03,
          })
        );
        const fallenPetalMat = this.reg(
          new THREE.MeshStandardMaterial({
            color: '#FAD2E0',
            roughness: 0.82,
          })
        );
        const cordMat = this.reg(new THREE.MeshStandardMaterial({ color: '#221816', roughness: 0.85 }));

        // Carved Kyoto dark timber & granite planter base with 4 separate perimeter rim planks (ZERO Z-fighting!)
        const plinth = new THREE.Mesh(this.box(0.84, 0.06, 0.84), this.graniteMat);
        plinth.position.y = 0.03;
        plinth.receiveShadow = true;
        inner.add(plinth);

        const planter = new THREE.Mesh(this.box(0.8, 0.32, 0.8), this.mahoganyMat);
        planter.position.y = 0.21;
        planter.castShadow = true;
        planter.receiveShadow = true;
        inner.add(planter);

        // 4 brass corner accents on planter
        for (const [cx, cz] of [
          [-0.4, -0.4],
          [0.4, -0.4],
          [-0.4, 0.4],
          [0.4, 0.4],
        ]) {
          const post = new THREE.Mesh(this.box(0.055, 0.34, 0.055), this.woodMat);
          post.position.set(cx, 0.22, cz);
          inner.add(post);
          const cap = new THREE.Mesh(this.box(0.065, 0.025, 0.065), this.brassMat);
          cap.position.set(cx, 0.39, cz);
          inner.add(cap);
        }

        // Open perimeter rim planks (top at y=0.405, well above recessed moss at y=0.355)
        for (const sz of [-0.4, 0.4]) {
          const rimZ = new THREE.Mesh(this.box(0.88, 0.05, 0.08), this.woodMat);
          rimZ.position.set(0, 0.38, sz);
          rimZ.castShadow = true;
          inner.add(rimZ);
        }
        for (const sx of [-0.4, 0.4]) {
          const rimX = new THREE.Mesh(this.box(0.08, 0.05, 0.72), this.woodMat);
          rimX.position.set(sx, 0.38, 0);
          rimX.castShadow = true;
          inner.add(rimX);
        }

        // Recessed velvety Kyoto moss bed + mossy garden stones + scattered fallen sakura petals
        const mossBed = new THREE.Mesh(this.box(0.72, 0.04, 0.72), this.mossMat);
        mossBed.position.y = 0.335;
        mossBed.receiveShadow = true;
        inner.add(mossBed);

        for (const [rx, rz, rs] of [
          [-0.22, 0.18, 0.07],
          [0.24, -0.16, 0.06],
          [0.14, 0.22, 0.05],
        ]) {
          const rock = new THREE.Mesh(this.reg(new THREE.DodecahedronGeometry(rs, 0)), this.graniteMat);
          rock.scale.set(1.25, 0.65, 1.0);
          rock.position.set(rx, 0.37, rz);
          inner.add(rock);
        }

        // Scattered tiny fallen pink petals resting on moss
        const petalGeo = this.reg(new THREE.CircleGeometry(0.022, 5));
        for (const [px, pz, rot] of [
          [-0.24, -0.18, 0.3],
          [-0.12, 0.24, 1.1],
          [0.18, 0.09, 2.2],
          [0.26, 0.24, 0.8],
          [-0.28, 0.04, 1.7],
          [0.05, -0.25, 2.9],
          [0.28, -0.02, 0.4],
          [-0.08, -0.12, 1.4],
          [0.12, -0.22, 2.1],
          [-0.18, 0.12, 0.9],
        ]) {
          const petal = new THREE.Mesh(petalGeo, fallenPetalMat);
          petal.rotation.set(-Math.PI / 2, 0, rot);
          petal.position.set(px, 0.358, pz);
          inner.add(petal);
        }

        // Gnarled multi-segment curved dark cherry-bark trunk
        const lowerTrunk = new THREE.Mesh(this.cyl(0.095, 0.145, 0.62), cherryBarkMat);
        lowerTrunk.position.set(-0.02, 0.64, 0);
        lowerTrunk.rotation.z = -0.12;
        lowerTrunk.castShadow = true;
        inner.add(lowerTrunk);

        const upperTrunk = new THREE.Mesh(this.cyl(0.068, 0.098, 0.68), cherryBarkMat);
        upperTrunk.position.set(0.03, 1.22, -0.01);
        upperTrunk.rotation.z = 0.09;
        upperTrunk.castShadow = true;
        inner.add(upperTrunk);

        // 6 graceful spreading cherry limbs & slender twigs
        const limbs: Array<[number, number, number, number, number, number, number, number]> = [
          [-0.24, 1.46, 0.1, 0.026, 0.052, 0.68, 0.68, 0.22],
          [0.28, 1.52, -0.08, 0.026, 0.05, 0.72, -0.66, -0.18],
          [0.08, 1.56, 0.22, 0.022, 0.042, 0.56, -0.22, 0.66],
          [-0.14, 1.58, -0.22, 0.022, 0.042, 0.58, 0.32, -0.64],
          [-0.44, 1.66, 0.2, 0.014, 0.026, 0.42, 0.92, 0.26],
          [0.46, 1.72, -0.14, 0.014, 0.026, 0.44, -0.88, -0.2],
        ];
        for (const [bx, by, bz, rt, rb, bh, rz, rx] of limbs) {
          const limb = new THREE.Mesh(this.cyl(rt, rb, bh), cherryBarkMat);
          limb.position.set(bx, by, bz);
          limb.rotation.set(rx, 0, rz);
          limb.castShadow = true;
          inner.add(limb);
        }

        // 28 layered botanical cherry blossom spray cards (airy feathery Kyoto sakura canopy — ZERO balloons!)
        const sprayGeo = this.reg(new THREE.PlaneGeometry(0.54, 0.54));
        const canopySprays: Array<[number, number, number, number, number, number, number]> = [
          // Crown center & high arch
          [0.0, 1.96, 0.0, 1.12, 0.58, 0.2, 0.05],
          [0.02, 1.98, 0.02, 1.08, 0.54, 1.75, -0.05],
          [-0.14, 1.92, 0.14, 0.96, 0.42, 0.72, 0.15],
          [0.16, 1.94, -0.12, 0.98, -0.4, 2.32, -0.12],
          [-0.12, 1.91, -0.16, 0.94, -0.45, -2.15, 0.1],
          [0.14, 1.9, 0.16, 0.92, 0.45, 0.5, -0.1],
          // Left sweeping bough
          [-0.42, 1.74, 0.18, 1.02, 0.32, 0.4, 0.22],
          [-0.46, 1.78, 0.22, 0.96, 0.36, 1.95, -0.15],
          [-0.56, 1.68, 0.26, 0.86, 0.46, 0.85, 0.28],
          [-0.36, 1.64, 0.06, 0.88, 0.28, -0.5, 0.18],
          [-0.48, 1.72, -0.08, 0.9, -0.32, 2.75, 0.16],
          // Right sweeping bough
          [0.44, 1.78, -0.14, 1.04, -0.3, 2.5, -0.2],
          [0.48, 1.82, -0.12, 0.96, 0.34, 0.95, 0.18],
          [0.58, 1.7, -0.2, 0.86, -0.44, -2.2, -0.24],
          [0.36, 1.66, 0.08, 0.88, 0.32, 1.25, -0.16],
          [0.46, 1.72, 0.16, 0.9, 0.38, 0.35, -0.14],
          // Front blossom clusters
          [0.12, 1.7, 0.36, 0.94, 0.44, 0.1, 0.08],
          [0.1, 1.74, 0.38, 0.9, 0.4, 1.65, -0.08],
          [-0.14, 1.68, 0.34, 0.88, 0.42, -0.35, 0.12],
          [0.28, 1.62, 0.32, 0.82, 0.48, 0.65, -0.15],
          // Back blossom clusters
          [-0.16, 1.72, -0.36, 0.94, -0.42, 3.0, -0.1],
          [-0.14, 1.76, -0.34, 0.88, -0.38, 1.45, 0.12],
          [0.16, 1.74, -0.36, 0.9, -0.42, -2.6, 0.08],
          [-0.32, 1.66, -0.28, 0.84, -0.36, -1.9, 0.18],
          // Soft lower weeping sprays framing lanterns
          [-0.32, 1.54, 0.24, 0.74, 0.25, 0.6, 0.2],
          [0.32, 1.56, 0.18, 0.74, 0.25, -0.7, -0.2],
          [0.0, 1.68, -0.16, 0.84, -0.28, 2.1, 0.05],
          [0.0, 1.76, 0.16, 0.86, 0.3, 0.45, -0.05],
        ];
        for (const [sx, sy, sz, sc, rx, ry, rz] of canopySprays) {
          const card = new THREE.Mesh(sprayGeo, this.sakuraClusterMat);
          card.position.set(sx, sy, sz);
          card.scale.setScalar(sc);
          card.rotation.set(rx, ry, rz);
          card.castShadow = true;
          inner.add(card);
        }

        // 2 delicate hanging Kyoto paper chochin lanterns with cords & dark timber caps
        for (const [lx, ly, lz] of [
          [-0.44, 1.32, 0.22],
          [0.44, 1.36, 0.12],
        ]) {
          const cord = new THREE.Mesh(this.cyl(0.005, 0.005, 0.22), cordMat);
          cord.position.set(lx, ly + 0.17, lz);
          inner.add(cord);
          const capTop = new THREE.Mesh(this.cyl(0.042, 0.042, 0.018), cordMat);
          capTop.position.set(lx, ly + 0.072, lz);
          inner.add(capTop);
          const lnt = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.068, 12, 10)), this.lampShadeAmber);
          lnt.scale.set(0.88, 1.18, 0.88);
          lnt.position.set(lx, ly, lz);
          inner.add(lnt);
          const capBot = new THREE.Mesh(this.cyl(0.036, 0.036, 0.016), cordMat);
          capBot.position.set(lx, ly - 0.072, lz);
          inner.add(capBot);
        }
        break;
      }

      case 'decor_golden_cat': {
        // Sculpted Golden Maneki-neko lucky cat with ears, eyes, whiskers, koban gold coin, resting paw & crimson brocade tasseled cushion!
        const inkMat = this.mat('maneki_ink', () => new THREE.MeshStandardMaterial({ color: '#181210', roughness: 0.4 }));
        const crimsonMat = this.mat('maneki_crimson', () => new THREE.MeshStandardMaterial({ color: '#B8252E', roughness: 0.42 }));
        const stand = new THREE.Mesh(this.box(0.6, 0.48, 0.6), this.mahoganyMat);
        stand.position.y = 0.24;
        stand.castShadow = true;
        stand.receiveShadow = true;
        inner.add(stand);
        const standTrim = new THREE.Mesh(this.box(0.64, 0.04, 0.64), this.brassMat);
        standTrim.position.y = 0.5;
        const cushion = new THREE.Mesh(this.box(0.54, 0.11, 0.54), crimsonMat);
        cushion.position.y = 0.57;
        cushion.castShadow = true;
        inner.add(standTrim, cushion);
        // 4 gold brocade corner tassels draping from the crimson plinth cushion
        for (const cx of [-0.27, 0.27]) {
          for (const cz of [-0.27, 0.27]) {
            const tassel = new THREE.Mesh(this.cyl(0.016, 0.026, 0.08, 6), this.brassMat);
            tassel.position.set(cx, 0.53, cz);
            inner.add(tassel);
          }
        }
        // Sculpted plump cat body & head (cached spheres)
        const catBody = new THREE.Mesh(this.sph(0.23, 12, 10), this.brassMat);
        catBody.scale.set(1.0, 1.15, 0.94);
        catBody.position.y = 0.85;
        catBody.castShadow = true;
        inner.add(catBody);
        const catHead = new THREE.Mesh(this.sph(0.2, 12, 10), this.brassMat);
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
        // Cute face details facing +Z (eyes, nose & whiskers)
        for (const fx of [-0.075, 0.075]) {
          const eye = new THREE.Mesh(this.sph(0.024, 8, 6), inkMat);
          eye.position.set(fx, 1.21, 0.185);
          inner.add(eye);
          for (const wy of [1.145, 1.175]) {
            const whisker = new THREE.Mesh(this.box(0.075, 0.008, 0.008), inkMat);
            whisker.position.set(fx * 1.9, wy, 0.175);
            whisker.rotation.z = fx < 0 ? (wy > 1.16 ? -0.14 : 0.14) : wy > 1.16 ? 0.14 : -0.14;
            inner.add(whisker);
          }
        }
        const nose = new THREE.Mesh(this.sph(0.02, 8, 6), crimsonMat);
        nose.position.set(0, 1.16, 0.195);
        inner.add(nose);
        // Raised beckoning paw + resting paw clutching oval gold Koban coin!
        const raisedPaw = new THREE.Mesh(this.cyl(0.052, 0.058, 0.26, 8), this.brassMat);
        raisedPaw.position.set(0.21, 1.16, 0.1);
        raisedPaw.rotation.z = -0.25;
        raisedPaw.rotation.x = 0.2;
        const pawTip = new THREE.Mesh(this.sph(0.054, 8, 6), this.brassMat);
        pawTip.position.set(0.24, 1.28, 0.125);
        const holdPaw = new THREE.Mesh(this.cyl(0.044, 0.048, 0.18, 8), this.brassMat);
        holdPaw.position.set(-0.15, 0.87, 0.18);
        holdPaw.rotation.z = 0.65;
        const koban = new THREE.Mesh(this.cyl(0.095, 0.095, 0.035, 10), this.lampShadeAmber);
        koban.rotation.x = Math.PI / 2;
        koban.scale.set(0.75, 1, 1.25);
        koban.position.set(-0.04, 0.85, 0.225);
        const kobanRim = new THREE.Mesh(this.cyl(0.105, 0.105, 0.022, 10), this.brassMat);
        kobanRim.rotation.x = Math.PI / 2;
        kobanRim.scale.set(0.75, 1, 1.25);
        kobanRim.position.set(-0.04, 0.85, 0.216);
        inner.add(raisedPaw, pawTip, holdPaw, koban, kobanRim);
        // Crimson collar + golden shrine bell
        const collar = new THREE.Mesh(this.torus(0.16, 0.032, 6, 12), crimsonMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 1.02;
        const bell = new THREE.Mesh(this.sph(0.048, 8, 6), this.lampShadeAmber);
        bell.position.set(0, 0.99, 0.175);
        inner.add(collar, bell);
        break;
      }

      case 'decor_wine_cellar': {
        // Illuminated oak & mahogany temperature-controlled sommelier wine & sake vault
        const backWall = new THREE.Mesh(this.box(w - 0.1, 1.76, 0.08), this.mahoganyMat);
        backWall.position.set(0, 0.88, -0.27);
        backWall.castShadow = true;
        backWall.receiveShadow = true;
        inner.add(backWall);
        const plinth = new THREE.Mesh(this.box(w - 0.06, 0.14, 0.66), this.mahoganyMat);
        plinth.position.y = 0.07;
        plinth.castShadow = true;
        inner.add(plinth);
        for (const sx of [-(w - 0.16) / 2, (w - 0.16) / 2]) {
          const side = new THREE.Mesh(this.box(0.08, 1.66, 0.62), this.mahoganyMat);
          side.position.set(sx, 0.9, 0);
          side.castShadow = true;
          inner.add(side);
        }
        // Warm backlit amber cellar interior strip
        const cellarGlow = new THREE.Mesh(
          this.box(w - 0.24, 1.5, 0.02),
          this.reg(
            new THREE.MeshStandardMaterial({
              color: '#5C381F',
              emissive: '#B86E2B',
              emissiveIntensity: 0.42,
              roughness: 0.72,
            })
          )
        );
        cellarGlow.position.set(0, 0.92, -0.22);
        inner.add(cellarGlow);
        const bordeauxMat = this.reg(new THREE.MeshStandardMaterial({ color: '#1B4428', roughness: 0.16, metalness: 0.22 }));
        const burgundyMat = this.reg(new THREE.MeshStandardMaterial({ color: '#3E1C18', roughness: 0.18, metalness: 0.2 }));
        const sakeMat = this.reg(new THREE.MeshStandardMaterial({ color: '#1C365E', roughness: 0.18, metalness: 0.24 }));
        const labelMat = this.reg(new THREE.MeshStandardMaterial({ color: '#F3EAD4', roughness: 0.8 }));
        const bottleMats = [bordeauxMat, burgundyMat, sakeMat];
        for (let row = 0; row < 4; row++) {
          const sy = 0.24 + row * 0.36;
          const shelf = new THREE.Mesh(this.box(w - 0.22, 0.035, 0.46), this.oakMat);
          shelf.position.set(0, sy, 0.01);
          inner.add(shelf);
          for (let col = -3; col <= 3; col++) {
            const bm = bottleMats[(row + Math.abs(col)) % bottleMats.length];
            const bx = col * 0.22;
            const body = new THREE.Mesh(this.cyl(0.038, 0.038, 0.18), bm);
            body.position.set(bx, sy + 0.11, 0.04);
            inner.add(body);
            const neck = new THREE.Mesh(this.cyl(0.014, 0.024, 0.085), bm);
            neck.position.set(bx, sy + 0.23, 0.04);
            inner.add(neck);
            const foil = new THREE.Mesh(this.cyl(0.015, 0.015, 0.032), this.brassMat);
            foil.position.set(bx, sy + 0.275, 0.04);
            inner.add(foil);
            const lbl = new THREE.Mesh(this.box(0.056, 0.068, 0.012), labelMat);
            lbl.position.set(bx, sy + 0.11, 0.078);
            inner.add(lbl);
          }
        }
        // Double brass-framed French glass doors + handles + LED temp display
        const glassPane = new THREE.Mesh(this.box(w - 0.24, 1.54, 0.025), this.glassMat);
        glassPane.position.set(0, 0.92, 0.29);
        inner.add(glassPane);
        const centerMullion = new THREE.Mesh(this.box(0.035, 1.56, 0.045), this.brassMat);
        centerMullion.position.set(0, 0.92, 0.305);
        inner.add(centerMullion);
        for (const hx of [-0.065, 0.065]) {
          const handle = new THREE.Mesh(this.cyl(0.012, 0.012, 0.24), this.brassMat);
          handle.position.set(hx, 0.92, 0.34);
          inner.add(handle);
        }
        const crown = new THREE.Mesh(this.box(w - 0.04, 0.1, 0.68), this.mahoganyMat);
        crown.position.y = 1.78;
        crown.castShadow = true;
        inner.add(crown);
        const crownTrim = new THREE.Mesh(this.box(w - 0.02, 0.035, 0.7), this.brassMat);
        crownTrim.position.y = 1.73;
        inner.add(crownTrim);
        const tempLed = new THREE.Mesh(
          this.box(0.16, 0.04, 0.02),
          this.reg(new THREE.MeshBasicMaterial({ color: '#64E3FF' }))
        );
        tempLed.position.set(0, 1.78, 0.345);
        inner.add(tempLed);
        break;
      }

      case 'decor_fountain': {
        // Tiered European Carrara marble courtyard fountain with recessed water pool, arcing water jets & splash ripples!
        // Stepped octagonal base plinth
        const plinth = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.95, 0.98, 0.08, 8)), this.marbleMat);
        plinth.position.y = 0.04;
        plinth.receiveShadow = true;
        inner.add(plinth);
        // Hollow octagonal marble basin walls (8 sculpted segments so you see recessed depth!)
        const basinSegCount = 8;
        const basinRad = 0.84;
        const segLen = 2 * basinRad * Math.tan(Math.PI / basinSegCount) + 0.04;
        for (let i = 0; i < basinSegCount; i++) {
          const ang = (i / basinSegCount) * Math.PI * 2;
          const wall = new THREE.Mesh(this.box(segLen, 0.32, 0.12), this.marbleMat);
          wall.position.set(Math.sin(ang) * basinRad, 0.22, Math.cos(ang) * basinRad);
          wall.rotation.y = ang;
          wall.castShadow = true;
          wall.receiveShadow = true;
          inner.add(wall);
          const lip = new THREE.Mesh(this.box(segLen + 0.04, 0.055, 0.17), this.marbleMat);
          lip.position.set(Math.sin(ang) * basinRad, 0.39, Math.cos(ang) * basinRad);
          lip.rotation.y = ang;
          inner.add(lip);
        }
        // Recessed deep teal mosaic pool bed + animated translucent rippling water surface
        const poolBed = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.8, 0.8, 0.04, 16)), this.pondBedMat);
        poolBed.position.y = 0.1;
        poolBed.receiveShadow = true;
        inner.add(poolBed);
        const lowerWater = new THREE.Mesh(
          this.reg(new THREE.CylinderGeometry(0.8, 0.8, 0.02, 24)),
          this.waterSurfaceMat
        );
        lowerWater.position.y = 0.33;
        inner.add(lowerWater);

        // Expanding concentric splash ripple rings on lower basin
        for (let ri = 0; ri < 2; ri++) {
          const ringMat = this.reg(
            new THREE.MeshBasicMaterial({
              color: '#DDF9FF',
              transparent: true,
              opacity: 0.35,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          const ring = new THREE.Mesh(this.reg(new THREE.RingGeometry(0.16, 0.195, 24)), ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.345;
          ring.userData = { animType: 'ripple_ring', phase: ri * 0.5, maxScale: 3.1 };
          inner.add(ring);
        }

        // Fluted central Carrara marble column + molded rings
        const colBase = new THREE.Mesh(this.cyl(0.24, 0.3, 0.2), this.marbleMat);
        colBase.position.y = 0.42;
        inner.add(colBase);
        const col1 = new THREE.Mesh(this.cyl(0.15, 0.2, 0.56), this.marbleMat);
        col1.position.y = 0.78;
        col1.castShadow = true;
        inner.add(col1);

        // Upper scalloped marble bowl brimming with shimmering water
        const tier2 = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.46, 0.2, 0.18, 16)), this.marbleMat);
        tier2.position.y = 1.12;
        tier2.castShadow = true;
        inner.add(tier2);
        const tier2Rim = new THREE.Mesh(this.reg(new THREE.TorusGeometry(0.45, 0.032, 8, 24)), this.marbleMat);
        tier2Rim.rotation.x = Math.PI / 2;
        tier2Rim.position.y = 1.21;
        inner.add(tier2Rim);
        const upperWater = new THREE.Mesh(
          this.reg(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 20)),
          this.waterSurfaceMat
        );
        upperWater.position.y = 1.19;
        inner.add(upperWater);

        // Bronze finial nozzle spire
        const col2 = new THREE.Mesh(this.cyl(0.08, 0.11, 0.32), this.marbleMat);
        col2.position.y = 1.36;
        inner.add(col2);
        const nozzle = new THREE.Mesh(this.cyl(0.035, 0.07, 0.16), this.brassMat);
        nozzle.position.y = 1.56;
        inner.add(nozzle);

        // 4 Sculpted parabolic arcing shimmering water jets from spire -> upper bowl -> lower pool!
        for (let j = 0; j < 4; j++) {
          const ang = (j / 4) * Math.PI * 2 + Math.PI / 4;
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(Math.cos(ang) * 0.03, 1.62, Math.sin(ang) * 0.03),
            new THREE.Vector3(Math.cos(ang) * 0.36, 1.72, Math.sin(ang) * 0.36),
            new THREE.Vector3(Math.cos(ang) * 0.56, 0.34, Math.sin(ang) * 0.56)
          );
          const jetGeo = this.reg(new THREE.TubeGeometry(curve, 14, 0.018, 6, false));
          const jet = new THREE.Mesh(jetGeo, this.waterStreamMat);
          inner.add(jet);

          // Animated glistening water droplets arcing along the jet
          for (let di = 0; di < 2; di++) {
            const drop = new THREE.Mesh(
              this.reg(new THREE.SphereGeometry(0.024, 6, 6)),
              this.waterStreamMat
            );
            drop.userData = {
              animType: 'fountain_drop',
              angle: ang,
              phase: di * 0.5 + j * 0.13,
              startY: 1.62,
              endY: 0.34,
              radius: 0.52,
            };
            inner.add(drop);
          }
        }
        break;
      }

      case 'decor_koi_pond': {
        // Authentic Japanese Karesansui + Tsukubai Zen Koi Garden Set!
        // 1. Dark walnut exterior garden frame tray + raked white Zen gravel (枯山水) strip along front & left edges
        const outerFrame = new THREE.Mesh(this.box(w - 0.04, 0.12, d - 0.04), this.mahoganyMat);
        outerFrame.position.y = 0.06;
        outerFrame.castShadow = true;
        outerFrame.receiveShadow = true;
        inner.add(outerFrame);

        const gravelBase = new THREE.Mesh(this.box(w - 0.14, 0.03, d - 0.14), this.gravelMat);
        gravelBase.position.y = 0.125;
        gravelBase.receiveShadow = true;
        inner.add(gravelBase);

        // 2. Recessed Kyoto granite stone pond basin (offset slightly right-back so front/left show raked gravel & stepping stones!)
        const pCx = 0.08;
        const pCz = -0.02;
        const pW = 1.46;
        const pD = 1.38;
        const wallThick = 0.12;
        const wallH = 0.28;
        // 4 weathered granite stone coping walls forming a real recessed basin
        const northWall = new THREE.Mesh(this.box(pW + wallThick, wallH, wallThick), this.graniteMat);
        northWall.position.set(pCx, wallH / 2 + 0.04, pCz - pD / 2);
        northWall.castShadow = true;
        northWall.receiveShadow = true;
        inner.add(northWall);
        const southWall = new THREE.Mesh(this.box(pW + wallThick, wallH, wallThick), this.graniteMat);
        southWall.position.set(pCx, wallH / 2 + 0.04, pCz + pD / 2);
        southWall.castShadow = true;
        southWall.receiveShadow = true;
        inner.add(southWall);
        const eastWall = new THREE.Mesh(this.box(wallThick, wallH, pD - wallThick), this.graniteMat);
        eastWall.position.set(pCx + pW / 2, wallH / 2 + 0.04, pCz);
        eastWall.castShadow = true;
        eastWall.receiveShadow = true;
        inner.add(eastWall);
        const westWall = new THREE.Mesh(this.box(wallThick, wallH, pD - wallThick), this.graniteMat);
        westWall.position.set(pCx - pW / 2, wallH / 2 + 0.04, pCz);
        westWall.castShadow = true;
        westWall.receiveShadow = true;
        inner.add(westWall);

        // 3. Recessed submerged river-pebble pond floor (sits cleanly above gravelBase so deep riverbed & pebbles show through water!)
        const pondBed = new THREE.Mesh(this.box(pW - wallThick, 0.03, pD - wallThick), this.pondBedMat);
        pondBed.position.set(pCx, 0.158, pCz);
        pondBed.receiveShadow = true;
        inner.add(pondBed);

        // 4. Four sculpted 3D Japanese Nishikigoi koi swimming smoothly BELOW the translucent water surface!
        const koiSpecs: Array<{
          cx: number;
          cz: number;
          rx: number;
          rz: number;
          y: number;
          speed: number;
          phase: number;
          primary: string;
          spot: string;
          scale: number;
        }> = [
          // Kohaku (Pearl white with vibrant vermilion red dorsal patches)
          { cx: pCx + 0.06, cz: pCz + 0.08, rx: 0.36, rz: 0.28, y: 0.225, speed: 0.52, phase: 0.2, primary: '#FFF9F2', spot: '#E63B24', scale: 1.05 },
          // Yamabuki Ogon (Lustrous metallic gold koi)
          { cx: pCx - 0.04, cz: pCz + 0.04, rx: 0.28, rz: 0.34, y: 0.21, speed: -0.44, phase: 2.1, primary: '#F5B832', spot: '#FFE48C', scale: 0.96 },
          // Sanke (White, vermilion orange & deep ink spots)
          { cx: pCx + 0.12, cz: pCz - 0.06, rx: 0.26, rz: 0.22, y: 0.235, speed: 0.62, phase: 4.0, primary: '#F26426', spot: '#FFF8F0', scale: 0.9 },
          // Showa / Crimson koi
          { cx: pCx - 0.08, cz: pCz + 0.14, rx: 0.2, rz: 0.18, y: 0.205, speed: -0.58, phase: 5.3, primary: '#D93426', spot: '#1F1B1A', scale: 0.84 },
        ];
        for (const k of koiSpecs) {
          const koiGroup = this.buildKoiFish(k.primary, k.spot, k.scale);
          koiGroup.position.set(k.cx + k.rx, k.y, k.cz);
          koiGroup.userData = {
            animType: 'koi_orbit',
            cx: k.cx,
            cz: k.cz,
            rx: k.rx,
            rz: k.rz,
            speed: k.speed,
            phase: k.phase,
          };
          inner.add(koiGroup);
        }

        // 5. Realistic glossy translucent animated water plane (`waterSurfaceMat`) ABOVE the swimming koi!
        const pondWater = new THREE.Mesh(
          this.reg(new THREE.PlaneGeometry(pW - wallThick + 0.02, pD - wallThick + 0.02)),
          this.waterSurfaceMat
        );
        pondWater.rotation.x = -Math.PI / 2;
        pondWater.position.set(pCx, 0.282, pCz);
        inner.add(pondWater);

        // 6. Floating Water Lilies (notched green lily pads + delicate multi-petal lotus blossoms!)
        const padMat = this.reg(new THREE.MeshStandardMaterial({ color: '#2F6E3E', roughness: 0.52, side: THREE.DoubleSide }));
        const lotusPinkMat = this.reg(new THREE.MeshStandardMaterial({ color: '#F7A3BC', emissive: '#D66B8B', emissiveIntensity: 0.14, roughness: 0.58 }));
        const lotusCreamMat = this.reg(new THREE.MeshStandardMaterial({ color: '#FFF4E6', roughness: 0.52 }));
        const lilyPositions: Array<[number, number, number, number, boolean]> = [
          [pCx + 0.42, pCz + 0.36, 0.14, 0.4, true],
          [pCx + 0.26, pCz + 0.44, 0.1, 2.2, false],
          [pCx - 0.34, pCz + 0.34, 0.13, 1.3, true],
          [pCx + 0.45, pCz - 0.28, 0.11, 3.8, false],
        ];
        for (const [lx, lz, lrad, lrot, hasFlower] of lilyPositions) {
          // CircleGeometry with notch wedge for authentic lily pad silhouette!
          const pad = new THREE.Mesh(
            this.reg(new THREE.CircleGeometry(lrad, 16, 0, Math.PI * 1.82)),
            padMat
          );
          pad.rotation.set(-Math.PI / 2, 0, lrot);
          pad.position.set(lx, 0.289, lz);
          inner.add(pad);
          if (hasFlower) {
            const flower = new THREE.Group();
            flower.position.set(lx, 0.298, lz);
            const flMat = lx > 0 ? lotusPinkMat : lotusCreamMat;
            for (let p = 0; p < 6; p++) {
              const ang = (p / 6) * Math.PI * 2;
              const petal = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.032, 8, 6)), flMat);
              petal.scale.set(0.6, 0.45, 1.35);
              petal.position.set(Math.sin(ang) * 0.028, 0.012, Math.cos(ang) * 0.028);
              petal.rotation.y = ang;
              petal.rotation.x = -0.35;
              flower.add(petal);
            }
            const center = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.02, 8, 8)), this.lampShadeAmber);
            center.position.y = 0.018;
            flower.add(center);
            inner.add(flower);
          }
        }

        // 7. Natural Zen Mossy River Boulders & Flat Stepping Stones (枯山水景石)
        const boulders: Array<[number, number, number, number, number, number, boolean]> = [
          [pCx + 0.56, 0.3, pCz - 0.56, 0.26, 0.22, 0.22, true],
          [pCx + 0.32, 0.24, pCz - 0.62, 0.2, 0.16, 0.18, true],
          [pCx + 0.64, 0.22, pCz - 0.34, 0.18, 0.14, 0.19, false],
          [pCx - 0.56, 0.23, pCz + 0.52, 0.19, 0.13, 0.16, true],
          // Flat stepping stones resting on the dry raked gravel margin
          [-0.78, 0.155, 0.26, 0.14, 0.04, 0.12, false],
          [-0.74, 0.155, 0.66, 0.15, 0.04, 0.13, false],
          [-0.36, 0.155, 0.8, 0.16, 0.04, 0.12, false],
        ];
        for (const [bx, by, bz, sx, sy, sz, mossy] of boulders) {
          const rock = new THREE.Mesh(this.reg(new THREE.DodecahedronGeometry(1, 1)), this.graniteMat);
          rock.scale.set(sx, sy, sz);
          rock.position.set(bx, by, bz);
          rock.castShadow = true;
          rock.receiveShadow = true;
          inner.add(rock);
          if (mossy) {
            const cap = new THREE.Mesh(this.reg(new THREE.SphereGeometry(1, 10, 8)), this.mossMat);
            cap.scale.set(sx * 0.82, sy * 0.42, sz * 0.82);
            cap.position.set(bx, by + sy * 0.62, bz);
            inner.add(cap);
          }
        }

        // 8. Authentic Bamboo Shishi-odoshi / Kakehi Water Spout (竹筒流水裝置) + Glistening Water Stream + Splash Ripples!
        const spoutBaseX = pCx + 0.42;
        const spoutBaseZ = pCz - 0.52;
        for (const ox of [-0.075, 0.075]) {
          const bPost = new THREE.Mesh(this.cyl(0.024, 0.028, 0.48), this.bambooMat);
          bPost.position.set(spoutBaseX + ox, 0.44, spoutBaseZ);
          bPost.castShadow = true;
          inner.add(bPost);
        }
        const bCross = new THREE.Mesh(this.cyl(0.018, 0.018, 0.2), this.bambooMat);
        bCross.rotation.z = Math.PI / 2;
        bCross.position.set(spoutBaseX, 0.6, spoutBaseZ);
        inner.add(bCross);
        // Angled hollow green bamboo spout pouring forward into the pond
        const bSpout = new THREE.Mesh(this.cyl(0.032, 0.036, 0.42), this.bambooMat);
        bSpout.position.set(spoutBaseX - 0.06, 0.58, spoutBaseZ + 0.14);
        bSpout.rotation.x = Math.PI / 2 + 0.26;
        bSpout.rotation.z = 0.24;
        bSpout.castShadow = true;
        inner.add(bSpout);
        // Shimmering parabolic water stream pouring from bamboo tip into the pond!
        const spoutTipX = spoutBaseX - 0.11;
        const spoutTipZ = spoutBaseZ + 0.34;
        const streamCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(spoutTipX, 0.52, spoutTipZ),
          new THREE.Vector3(spoutTipX - 0.04, 0.44, spoutTipZ + 0.11),
          new THREE.Vector3(spoutTipX - 0.06, 0.27, spoutTipZ + 0.16)
        );
        const streamMesh = new THREE.Mesh(
          this.reg(new THREE.TubeGeometry(streamCurve, 12, 0.017, 6, false)),
          this.waterStreamMat
        );
        inner.add(streamMesh);
        // Expanding white-cyan splash ripples where the bamboo water stream hits the pond!
        for (let ri = 0; ri < 2; ri++) {
          const rMat = this.reg(
            new THREE.MeshBasicMaterial({
              color: '#E6FCFF',
              transparent: true,
              opacity: 0.42,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          const ripple = new THREE.Mesh(this.reg(new THREE.RingGeometry(0.045, 0.062, 20)), rMat);
          ripple.rotation.x = -Math.PI / 2;
          ripple.position.set(spoutTipX - 0.06, 0.29, spoutTipZ + 0.16);
          ripple.userData = { animType: 'ripple_ring', phase: ri * 0.5, maxScale: 3.6 };
          inner.add(ripple);
        }

        // 9. Authentic Carved Kyoto Stone Lantern (雪見／春日石燈籠) in back-left corner
        const lx = -0.66;
        const lz = -0.62;
        const lanBase = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 6)), this.graniteMat);
        lanBase.position.set(lx, 0.2, lz);
        lanBase.castShadow = true;
        inner.add(lanBase);
        const lanPillar = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.075, 0.095, 0.42, 6)), this.graniteMat);
        lanPillar.position.set(lx, 0.46, lz);
        lanPillar.castShadow = true;
        inner.add(lanPillar);
        const lanShelf = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.19, 0.13, 0.08, 6)), this.graniteMat);
        lanShelf.position.set(lx, 0.7, lz);
        inner.add(lanShelf);
        // Warm glowing washi-paper firebox core framed by 4 slender carved stone corner posts
        const lanCore = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.09, 0.09, 0.19, 6)), this.lampShadeAmber);
        lanCore.position.set(lx, 0.83, lz);
        inner.add(lanCore);
        for (let ci = 0; ci < 6; ci++) {
          const ca = (ci / 6) * Math.PI * 2;
          const post = new THREE.Mesh(this.box(0.028, 0.2, 0.028), this.graniteMat);
          post.position.set(lx + Math.cos(ca) * 0.11, 0.83, lz + Math.sin(ca) * 0.11);
          inner.add(post);
        }
        // Layered hexagonal pagoda roof + upturned lotus finial (宝珠)
        const roofLow = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.11, 0.29, 0.12, 6)), this.graniteMat);
        roofLow.position.set(lx, 0.99, lz);
        roofLow.castShadow = true;
        inner.add(roofLow);
        const roofTop = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.04, 0.12, 0.06, 6)), this.graniteMat);
        roofTop.position.set(lx, 1.08, lz);
        inner.add(roofTop);
        const finial = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.042, 8, 8)), this.graniteMat);
        finial.scale.set(1, 1.35, 1);
        finial.position.set(lx, 1.14, lz);
        inner.add(finial);
        break;
      }

      case 'decor_grand_piano': {
        // Kairosoft Limited Concert Grand Piano with authentic curved S-rim, golden cast-iron harp, ivory+ebony keys & bench!
        const glossyBlack = this.reg(
          new THREE.MeshPhysicalMaterial({
            color: '#141112',
            roughness: 0.08,
            metalness: 0.14,
            clearcoat: 1.0,
            clearcoatRoughness: 0.06,
            envMapIntensity: 1.5,
          })
        );
        // Authentic curved Concert Grand rim silhouette via Shape + ExtrudeGeometry
        const rimShape = new THREE.Shape();
        rimShape.moveTo(-0.72, -0.52);
        rimShape.lineTo(0.72, -0.52);
        rimShape.lineTo(0.72, -0.05);
        rimShape.bezierCurveTo(0.72, 0.26, 0.34, 0.28, 0.24, 0.56);
        rimShape.bezierCurveTo(0.14, 0.84, -0.36, 0.86, -0.62, 0.62);
        rimShape.bezierCurveTo(-0.74, 0.48, -0.72, 0.1, -0.72, -0.52);
        const bodyGeo = this.reg(
          new THREE.ExtrudeGeometry(rimShape, {
            depth: 0.24,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.02,
            bevelSegments: 2,
          })
        );
        bodyGeo.rotateX(Math.PI / 2);
        const body = new THREE.Mesh(bodyGeo, glossyBlack);
        body.position.set(0, 0.94, 0.1);
        body.castShadow = true;
        body.receiveShadow = true;
        inner.add(body);

        // Recessed golden cast-iron harp & taut copper piano strings inside the body!
        const harpGeo = this.reg(
          new THREE.ExtrudeGeometry(rimShape, { depth: 0.03, bevelEnabled: false })
        );
        harpGeo.rotateX(Math.PI / 2);
        const harp = new THREE.Mesh(harpGeo, this.brassMat);
        harp.scale.set(0.88, 1, 0.88);
        harp.position.set(-0.02, 0.955, 0.08);
        inner.add(harp);
        const crimsonFelt = this.reg(new THREE.MeshStandardMaterial({ color: '#8F1E28', roughness: 0.85 }));
        const feltStrip = new THREE.Mesh(this.box(1.18, 0.025, 0.07), crimsonFelt);
        feltStrip.position.set(0, 0.96, 0.36);
        inner.add(feltStrip);

        // Raised wing-shaped lid propped open at ~32° by an angled brass lid-stay rod!
        const lidGeo = this.reg(
          new THREE.ExtrudeGeometry(rimShape, {
            depth: 0.036,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.008,
            bevelSegments: 1,
          })
        );
        lidGeo.rotateX(Math.PI / 2);
        const lidPivot = new THREE.Group();
        lidPivot.position.set(-0.72, 0.97, 0.1);
        lidPivot.rotation.z = 0.48;
        const lid = new THREE.Mesh(lidGeo, glossyBlack);
        lid.position.set(0.72, 0, 0);
        lid.castShadow = true;
        lidPivot.add(lid);
        inner.add(lidPivot);
        const propStick = new THREE.Mesh(this.cyl(0.012, 0.012, 0.68), this.brassMat);
        propStick.position.set(0.46, 1.24, -0.02);
        propStick.rotation.z = -0.14;
        inner.add(propStick);

        // Keybed + Crisp White Ivory Keys + Black Ebony Sharp Keys facing +Z!
        const keybed = new THREE.Mesh(this.box(1.38, 0.09, 0.28), glossyBlack);
        keybed.position.set(0, 0.72, 0.56);
        keybed.castShadow = true;
        inner.add(keybed);
        const whiteKeys = new THREE.Mesh(this.box(1.26, 0.032, 0.2), this.marbleMat);
        whiteKeys.position.set(0, 0.775, 0.58);
        inner.add(whiteKeys);
        // Ebony sharp key clusters (classic 2-3 piano octave pattern)
        for (let k = -11; k <= 11; k++) {
          if (Math.abs(k) % 7 === 0 || Math.abs(k) % 7 === 3) continue;
          const bKey = new THREE.Mesh(this.box(0.026, 0.024, 0.115), glossyBlack);
          bKey.position.set(k * 0.052, 0.796, 0.535);
          inner.add(bKey);
        }
        // Music desk + open ivory sheet music pages
        const desk = new THREE.Mesh(this.box(0.56, 0.22, 0.025), glossyBlack);
        desk.position.set(0, 1.04, 0.42);
        desk.rotation.x = -0.25;
        inner.add(desk);
        const sheetMat = this.reg(new THREE.MeshStandardMaterial({ color: '#FAF3E3', roughness: 0.85 }));
        const sheet = new THREE.Mesh(this.box(0.42, 0.18, 0.015), sheetMat);
        sheet.position.set(0, 1.05, 0.44);
        sheet.rotation.x = -0.25;
        inner.add(sheet);

        // 3 Tapered turned piano legs with gleaming brass casters
        for (const [lx, lz] of [
          [-0.6, 0.44],
          [0.6, 0.44],
          [-0.24, -0.58],
        ]) {
          const leg = new THREE.Mesh(this.cyl(0.056, 0.036, 0.66), glossyBlack);
          leg.position.set(lx, 0.37, lz);
          leg.castShadow = true;
          inner.add(leg);
          const caster = new THREE.Mesh(this.cyl(0.032, 0.032, 0.05), this.brassMat);
          caster.position.set(lx, 0.025, lz);
          inner.add(caster);
        }
        // Brass 3-pedal lyre
        for (const px of [-0.08, 0.08]) {
          const strut = new THREE.Mesh(this.cyl(0.014, 0.014, 0.56), glossyBlack);
          strut.position.set(px, 0.4, 0.32);
          inner.add(strut);
        }
        const lyreBox = new THREE.Mesh(this.box(0.24, 0.06, 0.08), glossyBlack);
        lyreBox.position.set(0, 0.11, 0.32);
        inner.add(lyreBox);
        for (const pdx of [-0.065, 0, 0.065]) {
          const pedal = new THREE.Mesh(this.box(0.028, 0.018, 0.09), this.brassMat);
          pedal.position.set(pdx, 0.1, 0.38);
          inner.add(pedal);
        }
        // Matching tufted burgundy leather pianist bench in front
        const benchCushion = new THREE.Mesh(this.box(0.68, 0.07, 0.3), this.leatherMat);
        benchCushion.position.set(0, 0.46, 0.92);
        benchCushion.castShadow = true;
        inner.add(benchCushion);
        const benchFrame = new THREE.Mesh(this.box(0.7, 0.05, 0.32), glossyBlack);
        benchFrame.position.set(0, 0.4, 0.92);
        inner.add(benchFrame);
        for (const [bx, bz] of [
          [-0.3, 0.8],
          [0.3, 0.8],
          [-0.3, 1.04],
          [0.3, 1.04],
        ]) {
          const bLeg = new THREE.Mesh(this.cyl(0.024, 0.018, 0.38), glossyBlack);
          bLeg.position.set(bx, 0.19, bz);
          inner.add(bLeg);
        }
        break;
      }

      case 'decor_sushi_bar': {
        // Authentic Hinoki Cypress Master Itamae Sushi Station (recessed kickplate, slatted front, noren, crushed-ice sashimi case, geta nigiri & yanagiba knife!)
        const kick = new THREE.Mesh(this.box(w - 0.18, 0.1, d - 0.26), this.castIronMat);
        kick.position.y = 0.05;
        const counterBase = new THREE.Mesh(this.box(w - 0.1, 0.76, d - 0.18), this.woodMat);
        counterBase.position.y = 0.46;
        counterBase.castShadow = true;
        counterBase.receiveShadow = true;
        inner.add(kick, counterBase);
        // Fine vertical Hinoki cypress front slats
        for (let sx = -0.82; sx <= 0.82; sx += 0.12) {
          const slat = new THREE.Mesh(this.box(0.055, 0.72, 0.03), this.hinokiMat);
          slat.position.set(sx, 0.46, (d - 0.16) / 2);
          inner.add(slat);
        }
        // Brass footrest bar along guest side (+Z)
        const footRail = new THREE.Mesh(this.cyl(0.018, 0.018, w - 0.24), this.brassMat);
        footRail.rotation.z = Math.PI / 2;
        footRail.position.set(0, 0.16, d / 2 - 0.02);
        inner.add(footRail);
        // Thick honed pale Hinoki cypress slab counter top
        const slab = new THREE.Mesh(this.box(w - 0.02, 0.09, d - 0.06), this.hinokiMat);
        slab.position.y = 0.885;
        slab.castShadow = true;
        slab.receiveShadow = true;
        inner.add(slab);

        // Two sturdy grounded Hinoki corner posts supporting the overhead timber lintel beam (NO floating beam!)
        for (const px of [-(w / 2 - 0.09), w / 2 - 0.09]) {
          const pillar = new THREE.Mesh(this.box(0.095, 2.28, 0.095), this.hinokiMat);
          pillar.position.set(px, 1.14, d / 2 - 0.12);
          pillar.castShadow = true;
          inner.add(pillar);
        }
        const beam = new THREE.Mesh(this.box(w + 0.06, 0.12, 0.14), this.mahoganyMat);
        beam.position.set(0, 2.28, d / 2 - 0.12);
        beam.castShadow = true;
        inner.add(beam);
        // Indigo Japanese Noren cloth curtains hanging beneath the lintel beam
        const norenMat = this.reg(new THREE.MeshStandardMaterial({ color: '#1E3557', roughness: 0.86, side: THREE.DoubleSide }));
        for (let ni = 0; ni < 4; ni++) {
          const nx = -0.63 + ni * 0.42;
          const panel = new THREE.Mesh(this.box(0.36, 0.34, 0.018), norenMat);
          panel.position.set(nx, 2.04, d / 2 - 0.12);
          inner.add(panel);
          const crest = new THREE.Mesh(this.reg(new THREE.CylinderGeometry(0.065, 0.065, 0.022, 12)), this.marbleMat);
          crest.rotation.x = Math.PI / 2;
          crest.position.set(nx, 2.04, d / 2 - 0.12);
          inner.add(crest);
        }
        // Twin warm Kyoto chochin lanterns suspended from the beam ends
        const crimsonTrim = this.reg(new THREE.MeshStandardMaterial({ color: '#A8262A', roughness: 0.5 }));
        for (const lx of [-0.74, 0.74]) {
          const lantern = new THREE.Mesh(this.cyl(0.09, 0.09, 0.22), this.lampShadeAmber);
          lantern.position.set(lx, 1.88, d / 2 - 0.02);
          inner.add(lantern);
          for (const capY of [2.0, 1.76]) {
            const cap = new THREE.Mesh(this.cyl(0.065, 0.065, 0.03), crimsonTrim);
            cap.position.set(lx, capY, d / 2 - 0.02);
            inner.add(cap);
          }
        }

        // Refrigerated glass sashimi neta showcase with crushed-ice bed & detailed sashimi blocks + shiso leaves
        const caseBase = new THREE.Mesh(this.box(1.18, 0.06, 0.34), this.hinokiMat);
        caseBase.position.set(-0.26, 0.96, 0.16);
        inner.add(caseBase);
        const iceMat = this.reg(
          new THREE.MeshStandardMaterial({ color: '#EAF8FF', roughness: 0.28, metalness: 0.08 })
        );
        const iceBed = new THREE.Mesh(this.box(1.1, 0.04, 0.26), iceMat);
        iceBed.position.set(-0.26, 1.0, 0.16);
        inner.add(iceBed);
        const sashimiPalette: Array<[string, string]> = [
          ['#F47E58', '#FFD8C4'], // Marbled Salmon
          ['#C82A38', '#E65C68'], // Ruby Maguro Tuna
          ['#8C431C', '#D68C45'], // Seared Unagi
          ['#F6CE52', '#FCE694'], // Golden Tamago
        ];
        sashimiPalette.forEach(([col, stripe], i) => {
          const sx = -0.66 + i * 0.27;
          const shiso = new THREE.Mesh(this.box(0.21, 0.012, 0.17), this.plantMat);
          shiso.position.set(sx, 1.022, 0.16);
          inner.add(shiso);
          const block = new THREE.Mesh(
            this.box(0.18, 0.055, 0.12),
            this.reg(new THREE.MeshStandardMaterial({ color: col, roughness: 0.32 }))
          );
          block.position.set(sx, 1.055, 0.16);
          inner.add(block);
          const fatStripe = new THREE.Mesh(
            this.box(0.182, 0.012, 0.025),
            this.reg(new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.28 }))
          );
          fatStripe.position.set(sx, 1.084, 0.16);
          inner.add(fatStripe);
        });
        const netaGlass = new THREE.Mesh(this.box(1.16, 0.26, 0.32), this.glassMat);
        netaGlass.position.set(-0.26, 1.12, 0.16);
        inner.add(netaGlass);
        const netaTopBar = new THREE.Mesh(this.box(1.18, 0.03, 0.04), this.hinokiMat);
        netaTopBar.position.set(-0.26, 1.255, 0.02);
        inner.add(netaTopBar);

        // Itamae Hinoki cutting board + Yanagiba chef knife + wooden sushi geta + sake flask!
        const board = new THREE.Mesh(this.box(0.46, 0.035, 0.28), this.hinokiMat);
        board.position.set(0.58, 0.948, 0.08);
        inner.add(board);
        const blade = new THREE.Mesh(this.box(0.28, 0.008, 0.042), this.steelMat);
        blade.position.set(0.62, 0.972, 0.14);
        blade.rotation.y = 0.2;
        inner.add(blade);
        const knifeHandle = new THREE.Mesh(this.cyl(0.015, 0.015, 0.11), this.mahoganyMat);
        knifeHandle.rotation.z = Math.PI / 2;
        knifeHandle.rotation.y = 0.2;
        knifeHandle.position.set(0.44, 0.974, 0.175);
        inner.add(knifeHandle);
        // Sake tokkuri carafe + ceramic ochoko cup + wooden sushi geta with nigiri pieces
        const sakePot = new THREE.Mesh(this.cyl(0.022, 0.048, 0.14, 10), this.marbleMat);
        sakePot.position.set(0.68, 1.0, -0.18);
        const cup = new THREE.Mesh(this.cyl(0.026, 0.02, 0.04, 8), this.marbleMat);
        cup.position.set(0.56, 0.95, -0.16);
        const getaBoard = new THREE.Mesh(this.box(0.24, 0.024, 0.12), this.bambooMat);
        getaBoard.position.set(0.56, 0.96, -0.02);
        inner.add(sakePot, cup, getaBoard);
        const nigiriTopMats = [
          this.mat('sushi_salmon', () => new THREE.MeshStandardMaterial({ color: '#F47E58', roughness: 0.32 })),
          this.mat('sushi_tuna', () => new THREE.MeshStandardMaterial({ color: '#C82A38', roughness: 0.3 })),
          this.mat('sushi_tamago', () => new THREE.MeshStandardMaterial({ color: '#F6CE52', roughness: 0.36 })),
        ];
        for (let ni = 0; ni < 3; ni++) {
          const nx = 0.49 + ni * 0.07;
          const rice = new THREE.Mesh(this.box(0.046, 0.022, 0.028), this.porcelainMat);
          rice.position.set(nx, 0.982, -0.02);
          const fishTop = new THREE.Mesh(this.box(0.052, 0.012, 0.032), nigiriTopMats[ni]);
          fishTop.position.set(nx, 0.996, -0.02);
          inner.add(rice, fishTop);
        }
        break;
      }

      case 'decor_imperial_chandelier': {
        // Kairosoft Limited 3-Tier Versailles Crystal & Gilded Brass Chandelier (ceiling mounted!)
        const crystalMat = this.reg(
          new THREE.MeshPhysicalMaterial({
            color: '#F5FCFF',
            emissive: '#FFE8B3',
            emissiveIntensity: 0.48,
            roughness: 0.05,
            metalness: 0.12,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.86,
            envMapIntensity: 1.8,
          })
        );
        const waxMat = this.reg(new THREE.MeshStandardMaterial({ color: '#FFF7E6', roughness: 0.65 }));
        // Ornate ceiling medallion + gilded chain + crystal baluster column
        const medallion = new THREE.Mesh(this.cyl(0.24, 0.18, 0.08), this.brassMat);
        medallion.position.y = 3.58;
        inner.add(medallion);
        const chain = new THREE.Mesh(this.cyl(0.032, 0.032, 0.72), this.brassMat);
        chain.position.y = 3.22;
        inner.add(chain);
        const centralCore = new THREE.Mesh(this.cyl(0.06, 0.09, 0.82), crystalMat);
        centralCore.position.y = 2.68;
        inner.add(centralCore);

        const tiers: Array<[number, number, number]> = [
          [0.34, 3.0, 6],
          [0.64, 2.72, 10],
          [0.44, 2.46, 8],
        ];
        for (const [rad, yPos, count] of tiers) {
          const ring = new THREE.Mesh(this.reg(new THREE.TorusGeometry(rad, 0.032, 8, 28)), this.brassMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = yPos;
          inner.add(ring);
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2;
            const px = Math.cos(ang) * rad;
            const pz = Math.sin(ang) * rad;
            // Radial gilded spoke arm from central core to candle cup
            const arm = new THREE.Mesh(this.cyl(0.012, 0.012, rad), this.brassMat);
            arm.rotation.z = Math.PI / 2;
            arm.rotation.y = -ang;
            arm.position.set(px * 0.5, yPos, pz * 0.5);
            inner.add(arm);
            // Brass bobeche saucer + white taper candle + warm flame bulb
            const saucer = new THREE.Mesh(this.cyl(0.055, 0.035, 0.025), this.brassMat);
            saucer.position.set(px, yPos + 0.025, pz);
            inner.add(saucer);
            const candle = new THREE.Mesh(this.cyl(0.018, 0.02, 0.11), waxMat);
            candle.position.set(px, yPos + 0.09, pz);
            inner.add(candle);
            const flame = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.042, 8, 8)), this.lampBulbMat);
            flame.scale.set(0.75, 1.4, 0.75);
            flame.position.set(px, yPos + 0.175, pz);
            inner.add(flame);
            // Faceted crystal prism drop hanging beneath every bobeche!
            const prism = new THREE.Mesh(this.reg(new THREE.OctahedronGeometry(0.055, 0)), crystalMat);
            prism.scale.set(0.65, 1.65, 0.65);
            prism.position.set(px, yPos - 0.095, pz);
            inner.add(prism);
          }
        }
        // Grand multi-faceted finial diamond drop at bottom center
        const crystalDrop = new THREE.Mesh(this.reg(new THREE.OctahedronGeometry(0.16, 0)), crystalMat);
        crystalDrop.scale.set(0.85, 1.4, 0.85);
        crystalDrop.position.y = 2.16;
        inner.add(crystalDrop);
        break;
      }

      case 'chandelier': {
        // High-Craft 6-Arm Brass Bistro Chandelier with ceiling rosette, radial arms, bobeche saucers, wax tapers & glass finial
        const rosette = new THREE.Mesh(this.cyl(0.16, 0.12, 0.055, 12), this.brassMat);
        rosette.position.y = 3.55;
        const chain = new THREE.Mesh(this.cyl(0.022, 0.022, 0.78, 8), this.brassMat);
        chain.position.y = 3.16;
        const hub = new THREE.Mesh(this.sph(0.085, 10, 8), this.brassMat);
        hub.position.y = 2.74;
        const finialDrop = new THREE.Mesh(this.sph(0.062, 8, 6), this.glassMat);
        finialDrop.scale.set(0.8, 1.45, 0.8);
        finialDrop.position.y = 2.58;
        const ring = new THREE.Mesh(this.torus(0.45, 0.026, 6, 16), this.brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 2.74;
        inner.add(rosette, chain, hub, finialDrop, ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const px = Math.cos(ang) * 0.45;
          const pz = Math.sin(ang) * 0.45;
          const arm = new THREE.Mesh(this.cyl(0.011, 0.011, 0.44, 6), this.brassMat);
          arm.rotation.z = Math.PI / 2;
          arm.rotation.y = -ang;
          arm.position.set(px * 0.5, 2.74, pz * 0.5);
          const saucer = new THREE.Mesh(this.cyl(0.052, 0.032, 0.022, 8), this.brassMat);
          saucer.position.set(px, 2.765, pz);
          const taper = new THREE.Mesh(this.cyl(0.018, 0.02, 0.095, 8), this.porcelainMat);
          taper.position.set(px, 2.82, pz);
          const bulb = new THREE.Mesh(this.sph(0.044, 8, 6), this.lampBulbMat);
          bulb.scale.set(0.8, 1.35, 0.8);
          bulb.position.set(px, 2.9, pz);
          inner.add(arm, saucer, taper, bulb);
        }
        break;
      }

      case 'cctv': {
        // Commercial Dome-Bracket Security Camera with articulated mount, hooded housing, dark optical lens & red status LED
        const ledRedMat = this.mat('cctv_led_red', () => new THREE.MeshBasicMaterial({ color: '#FF453A' }));
        const mountPlate = new THREE.Mesh(this.cyl(0.095, 0.095, 0.03, 10), this.darkSteelMat);
        mountPlate.position.set(0, 2.66, -0.1);
        const bracketStem = new THREE.Mesh(this.cyl(0.022, 0.022, 0.24, 8), this.darkSteelMat);
        bracketStem.position.set(0, 2.53, -0.1);
        const swivelJoint = new THREE.Mesh(this.sph(0.034, 8, 6), this.chromeMat);
        swivelJoint.position.set(0, 2.41, -0.1);
        const camBody = new THREE.Mesh(this.box(0.18, 0.125, 0.3), this.steelMat);
        camBody.position.set(0, 2.36, 0.02);
        camBody.rotation.x = 0.22;
        const sunHood = new THREE.Mesh(this.box(0.21, 0.025, 0.34), this.porcelainMat);
        sunHood.position.set(0, 2.435, 0.035);
        sunHood.rotation.x = 0.22;
        const lensBarrel = new THREE.Mesh(this.cyl(0.048, 0.052, 0.08, 10), this.castIronMat);
        lensBarrel.rotation.x = Math.PI / 2 + 0.22;
        lensBarrel.position.set(0, 2.33, 0.18);
        const lensGlass = new THREE.Mesh(this.cyl(0.036, 0.036, 0.02, 10), this.glassMat);
        lensGlass.rotation.x = Math.PI / 2 + 0.22;
        lensGlass.position.set(0, 2.322, 0.218);
        const led = new THREE.Mesh(this.sph(0.018, 6, 6), ledRedMat);
        led.position.set(0.06, 2.365, 0.175);
        inner.add(mountPlate, bracketStem, swivelJoint, camBody, sunHood, lensBarrel, lensGlass, led);
        break;
      }

      case 'sprinkler': {
        // Commercial Fire Suppression Ceiling Sprinkler with chrome escutcheon rosette, frame arms, red thermal glass bulb & deflector plate
        const escutcheon = new THREE.Mesh(this.cyl(0.17, 0.14, 0.045, 12), this.chromeMat);
        escutcheon.position.y = 2.86;
        const collar = new THREE.Mesh(this.cyl(0.065, 0.055, 0.065, 10), this.brassMat);
        collar.position.y = 2.81;
        const thermalBulb = new THREE.Mesh(this.cyl(0.016, 0.016, 0.085, 8), this.enamelRedMat);
        thermalBulb.position.y = 2.74;
        for (const sx of [-0.042, 0.042]) {
          const yokeArm = new THREE.Mesh(this.box(0.016, 0.12, 0.016), this.brassMat);
          yokeArm.position.set(sx, 2.74, 0);
          inner.add(yokeArm);
        }
        const deflector = new THREE.Mesh(this.cyl(0.095, 0.075, 0.018, 10), this.brassMat);
        deflector.position.y = 2.675;
        inner.add(escutcheon, collar, thermalBulb, deflector);
        break;
      }

      case 'decor_hk_neon_sign': {
        // Retro Hong Kong Cha Chaan Teng freestanding neon sign stand (shared cached mats/geos only!)
        const plinth = new THREE.Mesh(this.box(0.76, 0.12, 0.56), this.mahoganyMat);
        plinth.position.y = 0.06;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        inner.add(plinth);
        const trim = new THREE.Mesh(this.box(0.8, 0.035, 0.6), this.brassMat);
        trim.position.y = 0.135;
        inner.add(trim);
        // Twin chrome/steel upright poles
        for (const px of [-0.28, 0.28]) {
          const pole = new THREE.Mesh(this.cyl(0.032, 0.038, 1.56), this.steelMat);
          pole.position.set(px, 0.9, 0);
          pole.castShadow = true;
          inner.add(pole);
          const cap = new THREE.Mesh(this.cyl(0.048, 0.048, 0.05), this.brassMat);
          cap.position.set(px, 1.69, 0);
          inner.add(cap);
        }
        // Dark steel lightbox backing + brass bezel
        const signBack = new THREE.Mesh(this.box(0.72, 0.88, 0.1), this.mahoganyMat);
        signBack.position.set(0, 1.24, 0);
        signBack.castShadow = true;
        inner.add(signBack);
        const topBar = new THREE.Mesh(this.box(0.78, 0.045, 0.14), this.hkNeonCyanMat);
        topBar.position.set(0, 1.69, 0.03);
        const botBar = new THREE.Mesh(this.box(0.78, 0.045, 0.14), this.hkNeonCyanMat);
        botBar.position.set(0, 0.79, 0.03);
        const leftBar = new THREE.Mesh(this.box(0.045, 0.88, 0.14), this.hkNeonCyanMat);
        leftBar.position.set(-0.37, 1.24, 0.03);
        const rightBar = new THREE.Mesh(this.box(0.045, 0.88, 0.14), this.hkNeonCyanMat);
        rightBar.position.set(0.37, 1.24, 0.03);
        inner.add(topBar, botBar, leftBar, rightBar);
        // Classic horizontal pink/cyan neon tubes mimicking HK ice-house lettering
        const neonRing = new THREE.Mesh(this.box(0.5, 0.09, 0.055), this.hkNeonPinkMat);
        neonRing.position.set(0, 1.44, 0.07);
        const neonMid = new THREE.Mesh(this.box(0.42, 0.14, 0.055), this.hkNeonPinkMat);
        neonMid.position.set(0, 1.18, 0.07);
        const neonCup = new THREE.Mesh(this.box(0.28, 0.08, 0.055), this.lampBulbMat);
        neonCup.position.set(0, 0.96, 0.07);
        inner.add(neonRing, neonMid, neonCup);
        break;
      }

      // === PHASE 6C: +16 HIGH-CRAFT DIORAMA FURNITURE MODELS ===

      case 'booth_sofa_4': {
        // Retro Diner / HK Cha Chaan Teng Leather Booth (2x1, 4 seats; matches Phase 6A booth anchors +/-0.56)
        const retroRedMat = this.mat('p6c_retro_booth_leather', () =>
          new THREE.MeshStandardMaterial({ color: 0x9b262a, roughness: 0.48, metalness: 0.06 })
        );
        const creamPipingMat = this.mat('p6c_retro_piping', () =>
          new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.52 })
        );
        const formicaTopMat = this.mat('p6c_formica_top', () =>
          new THREE.MeshStandardMaterial({ color: 0xf6efe4, roughness: 0.3, metalness: 0.05 })
        );
        // Narrowed tabletop (d - 0.34) preserves Phase 6A booth clearance
        const tableSlab = new THREE.Mesh(this.box(w - 0.18, 0.06, d - 0.34), formicaTopMat);
        tableSlab.position.y = 0.72;
        tableSlab.castShadow = true;
        tableSlab.receiveShadow = true;
        const chromeRim = new THREE.Mesh(this.box(w - 0.15, 0.036, d - 0.31), this.chromeMat);
        chromeRim.position.y = 0.715;
        const apron = new THREE.Mesh(this.box(w - 0.3, 0.05, d - 0.44), this.mahoganyMat);
        apron.position.y = 0.665;
        inner.add(tableSlab, chromeRim, apron);

        for (const px of [-w * 0.28, w * 0.28]) {
          const foot = new THREE.Mesh(this.cyl(0.14, 0.17, 0.04, 12), this.chromeMat);
          foot.position.set(px, 0.02, 0);
          const col = new THREE.Mesh(this.cyl(0.042, 0.048, 0.64, 10), this.chromeMat);
          col.position.set(px, 0.35, 0);
          inner.add(foot, col);
        }

        // Diner condiment caddy + miniature brass table lamp + 4 place settings
        this.addTableLamp(inner, 0, 0.75, 0, this.lampShadeAmber);
        const ketchupMat = this.mat('p6c_ketchup', () => new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.3 }));
        const mustardMat = this.mat('p6c_mustard', () => new THREE.MeshStandardMaterial({ color: 0xe2b12b, roughness: 0.35 }));
        const kBottle = new THREE.Mesh(this.cyl(0.018, 0.022, 0.11, 8), ketchupMat);
        kBottle.position.set(-0.22, 0.805, 0);
        const mBottle = new THREE.Mesh(this.cyl(0.018, 0.022, 0.11, 8), mustardMat);
        mBottle.position.set(-0.16, 0.805, 0.02);
        const napkinBox = new THREE.Mesh(this.box(0.08, 0.095, 0.05), this.chromeMat);
        napkinBox.position.set(0.22, 0.798, 0);
        inner.add(kBottle, mBottle, napkinBox);

        for (const sx of [-0.46, 0.46]) {
          this.addPlaceSetting(inner, sx, 0.755, -0.17, 0, 1, false);
          this.addPlaceSetting(inner, sx, 0.755, 0.17, 0, -1, false);
        }

        // Twin channel-tufted retro crimson leather sofas with cream piping & chrome plinths
        for (const side of [-1, 1]) {
          const plinth = new THREE.Mesh(this.box(w - 0.14, 0.1, 0.36), this.darkSteelMat);
          plinth.position.set(0, 0.05, side * 0.56);
          const kickTrim = new THREE.Mesh(this.box(w - 0.12, 0.025, 0.37), this.chromeMat);
          kickTrim.position.set(0, 0.095, side * 0.56);
          const seatBase = new THREE.Mesh(this.box(w - 0.16, 0.25, 0.34), this.mahoganyMat);
          seatBase.position.set(0, 0.225, side * 0.56);
          const seatPad = new THREE.Mesh(this.box(w - 0.18, 0.11, 0.36), retroRedMat);
          seatPad.position.set(0, 0.4, side * 0.55);
          seatPad.castShadow = true;
          const piping = new THREE.Mesh(this.box(w - 0.16, 0.02, 0.025), creamPipingMat);
          piping.position.set(0, 0.452, side * 0.375);
          const backFrame = new THREE.Mesh(this.box(w - 0.14, 0.58, 0.09), this.mahoganyMat);
          backFrame.position.set(0, 0.69, side * 0.75);
          backFrame.castShadow = true;
          const backCrest = new THREE.Mesh(this.box(w - 0.12, 0.045, 0.11), creamPipingMat);
          backCrest.position.set(0, 0.985, side * 0.74);
          inner.add(plinth, kickTrim, seatBase, seatPad, piping, backFrame, backCrest);

          for (let ci = 0; ci < 4; ci++) {
            const cx = -((w - 0.28) / 2) + ((w - 0.28) / 4) * (ci + 0.5);
            const rib = new THREE.Mesh(this.box((w - 0.28) / 4 - 0.025, 0.48, 0.065), retroRedMat);
            rib.position.set(cx, 0.7, side * 0.7);
            inner.add(rib);
          }
        }
        break;
      }

      case 'marble_bistro_2': {
        // Parisian 1x1 Round Carrara Marble Bistro Table with Brass Gallery Rim, 3-Claw Cast-Iron Pedestal & 2 Café Chairs
        const footHub = new THREE.Mesh(this.cyl(0.08, 0.1, 0.06, 10), this.castIronMat);
        footHub.position.y = 0.03;
        inner.add(footHub);
        for (let fi = 0; fi < 3; fi++) {
          const ang = (fi * Math.PI * 2) / 3 + Math.PI / 6;
          const claw = new THREE.Mesh(this.box(0.045, 0.04, 0.28), this.castIronMat);
          claw.position.set(Math.sin(ang) * 0.13, 0.025, Math.cos(ang) * 0.13);
          claw.rotation.y = ang;
          inner.add(claw);
        }
        const stem = new THREE.Mesh(this.cyl(0.035, 0.048, 0.64, 10), this.castIronMat);
        stem.position.y = 0.37;
        stem.castShadow = true;
        const brassKnop = new THREE.Mesh(this.sph(0.056, 8, 6), this.brassMat);
        brassKnop.position.y = 0.36;
        const spider = new THREE.Mesh(this.cyl(0.18, 0.06, 0.06, 10), this.castIronMat);
        spider.position.y = 0.69;
        const marbleTop = new THREE.Mesh(this.cyl(0.365, 0.37, 0.042, 16), this.marbleMat);
        marbleTop.position.y = 0.74;
        marbleTop.castShadow = true;
        marbleTop.receiveShadow = true;
        const brassGallery = new THREE.Mesh(this.torus(0.37, 0.014, 6, 16), this.brassMat);
        brassGallery.rotation.x = Math.PI / 2;
        brassGallery.position.y = 0.752;
        inner.add(stem, brassKnop, spider, marbleTop, brassGallery);

        // Parisian espresso + croissant saucer + miniature bud vase & candle
        const vase = new THREE.Mesh(this.cyl(0.022, 0.032, 0.095, 8), this.glassMat);
        vase.position.set(0, 0.808, -0.05);
        const roseMat = this.mat('p6c_bistro_rose', () => new THREE.MeshStandardMaterial({ color: 0xd94862, roughness: 0.5 }));
        const rose = new THREE.Mesh(this.sph(0.026, 6, 6), roseMat);
        rose.position.set(0, 0.875, -0.05);
        const candleBase = new THREE.Mesh(this.cyl(0.026, 0.03, 0.02, 8), this.brassMat);
        candleBase.position.set(0, 0.77, 0.06);
        const flame = new THREE.Mesh(this.sph(0.016, 6, 6), this.lampBulbMat);
        flame.position.set(0, 0.825, 0.06);
        inner.add(vase, rose, candleBase, flame);

        for (const side of [-1, 1]) {
          const cup = new THREE.Mesh(this.cyl(0.028, 0.022, 0.04, 8), this.porcelainMat);
          cup.position.set(side * 0.19, 0.78, 0.02);
          const saucer = new THREE.Mesh(this.cyl(0.052, 0.045, 0.01, 10), this.porcelainMat);
          saucer.position.set(side * 0.19, 0.766, 0.02);
          inner.add(cup, saucer);

          const ch = this.buildChair();
          ch.position.set(side * 0.68, 0, 0);
          ch.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          inner.add(ch);
        }
        break;
      }

      case 'hinoki_sushi_counter': {
        // Authentic 3x1 Ginza Hinoki Itamae Sushi Counter with Slatted Front, Glass Neta Case & 4 Swivel Bar Stools (+Z front)
        const kick = new THREE.Mesh(this.box(w - 0.12, 0.1, 0.62), this.castIronMat);
        kick.position.set(0, 0.05, -0.04);
        const body = new THREE.Mesh(this.box(w - 0.1, 0.74, 0.66), this.woodMat);
        body.position.set(0, 0.47, -0.04);
        body.castShadow = true;
        body.receiveShadow = true;
        const counterTop = new THREE.Mesh(this.box(w - 0.04, 0.085, 0.74), this.hinokiMat);
        counterTop.position.set(0, 0.88, -0.02);
        counterTop.castShadow = true;
        counterTop.receiveShadow = true;
        const frontLip = new THREE.Mesh(this.box(w - 0.02, 0.025, 0.04), this.brassMat);
        frontLip.position.set(0, 0.855, 0.35);
        inner.add(kick, body, counterTop, frontLip);

        // Vertical hinoki slats across front facade (+Z)
        const slatCount = 15;
        for (let si = 0; si < slatCount; si++) {
          const sx = -((w - 0.24) / 2) + ((w - 0.24) / (slatCount - 1)) * si;
          const slat = new THREE.Mesh(this.box(0.055, 0.68, 0.028), this.hinokiMat);
          slat.position.set(sx, 0.47, 0.3);
          inner.add(slat);
        }

        // Brass footrest rail along front (+Z)
        const footRail = new THREE.Mesh(this.cyl(0.018, 0.018, w - 0.2, 8), this.brassMat);
        footRail.rotation.z = Math.PI / 2;
        footRail.position.set(0, 0.18, 0.38);
        inner.add(footRail);
        for (const bx of [-w * 0.38, 0, w * 0.38]) {
          const brk = new THREE.Mesh(this.box(0.025, 0.025, 0.12), this.brassMat);
          brk.position.set(bx, 0.18, 0.32);
          inner.add(brk);
        }

        // Twin glass-fronted refrigerated neta (sashimi) display cases on top (-Z back half)
        const iceBedMat = this.mat('p6c_neta_ice', () =>
          new THREE.MeshStandardMaterial({ color: 0xe2f3fa, roughness: 0.25, metalness: 0.05 })
        );
        const netaColors = [0xd63939, 0xf27d42, 0xf7e3c8, 0xe8b93a, 0xc42847];
        for (const cx of [-0.62, 0.62]) {
          const caseBase = new THREE.Mesh(this.box(0.96, 0.05, 0.32), this.hinokiMat);
          caseBase.position.set(cx, 0.945, -0.17);
          const iceBed = new THREE.Mesh(this.box(0.88, 0.025, 0.26), iceBedMat);
          iceBed.position.set(cx, 0.975, -0.17);
          const glassHood = new THREE.Mesh(this.box(0.94, 0.22, 0.3), this.glassMat);
          glassHood.position.set(cx, 1.07, -0.17);
          const topBar = new THREE.Mesh(this.box(0.96, 0.025, 0.04), this.chromeMat);
          topBar.position.set(cx, 1.185, -0.02);
          inner.add(caseBase, iceBed, glassHood, topBar);
          for (let ni = 0; ni < 5; ni++) {
            const fMat = this.mat(`p6c_neta_${ni}`, () =>
              new THREE.MeshStandardMaterial({ color: netaColors[ni], roughness: 0.35 })
            );
            const fish = new THREE.Mesh(this.box(0.13, 0.038, 0.14), fMat);
            fish.position.set(cx - 0.32 + ni * 0.16, 1.005, -0.17);
            inner.add(fish);
          }
        }

        // Center hinoki cutting board, yanagiba knife, ceramic sake carafe & 4 front bar stools matching Phase 6A anchors
        const board = new THREE.Mesh(this.box(0.36, 0.03, 0.22), this.hinokiMat);
        board.position.set(0, 0.938, -0.1);
        const blade = new THREE.Mesh(this.box(0.24, 0.008, 0.026), this.chromeMat);
        blade.position.set(0.02, 0.958, -0.1);
        const sakeFlask = new THREE.Mesh(this.cyl(0.024, 0.038, 0.13, 8), this.porcelainMat);
        sakeFlask.position.set(0.08, 0.985, 0.14);
        inner.add(board, blade, sakeFlask);

        for (const sx of [-0.96, -0.32, 0.32, 0.96]) {
          const geta = new THREE.Mesh(this.box(0.22, 0.022, 0.12), this.hinokiMat);
          geta.position.set(sx, 0.933, 0.16);
          const teaCup = new THREE.Mesh(this.cyl(0.026, 0.022, 0.048, 8), this.mossMat);
          teaCup.position.set(sx + 0.14, 0.946, 0.18);
          inner.add(geta, teaCup);

          const stool = this.buildBarStool();
          stool.position.set(sx, 0, 0.72);
          inner.add(stool);
        }
        break;
      }

      case 'shoji_private_booth': {
        // Luxury 2x2 Japanese Shoji Private Suite (matches Phase 6A tatami anchors +/-0.40, +/-0.72)
        const tatamiMat = this.mat('p6c_shoji_tatami', () =>
          new THREE.MeshStandardMaterial({ color: 0xbfb386, roughness: 0.85 })
        );
        const heriMat = this.mat('p6c_shoji_heri', () =>
          new THREE.MeshStandardMaterial({ color: 0x26342a, roughness: 0.75 })
        );
        const washiMat = this.mat('p6c_shoji_washi', () =>
          new THREE.MeshStandardMaterial({
            color: 0xfff6e2,
            emissive: 0xffd796,
            emissiveIntensity: 0.24,
            roughness: 0.65,
            transparent: true,
            opacity: 0.92,
          })
        );
        const zabutonMat = this.mat('p6c_shoji_zabuton', () =>
          new THREE.MeshStandardMaterial({ color: 0x7c2228, roughness: 0.7 })
        );

        // Raised tatami dais with dark heri frame
        const dais = new THREE.Mesh(this.box(w - 0.06, 0.06, d - 0.06), this.woodMat);
        dais.position.y = 0.03;
        dais.receiveShadow = true;
        const matTop = new THREE.Mesh(this.box(w - 0.14, 0.02, d - 0.14), tatamiMat);
        matTop.position.y = 0.068;
        matTop.receiveShadow = true;
        const heriMid = new THREE.Mesh(this.box(w - 0.14, 0.022, 0.055), heriMat);
        heriMid.position.y = 0.07;
        inner.add(dais, matTop, heriMid);

        // Corner cedar posts + translucent backlit shoji lattice privacy screens on left & right flanks
        for (const px of [-(w / 2 - 0.07), w / 2 - 0.07]) {
          for (const pz of [-(d / 2 - 0.07), d / 2 - 0.07]) {
            const post = new THREE.Mesh(this.box(0.075, 1.48, 0.075), this.woodMat);
            post.position.set(px, 0.74, pz);
            post.castShadow = true;
            inner.add(post);
          }
          // Side shoji lattice screen along X edges
          const screenWashi = new THREE.Mesh(this.box(0.024, 1.24, d - 0.24), washiMat);
          screenWashi.position.set(px, 0.76, 0);
          const screenTop = new THREE.Mesh(this.box(0.06, 0.05, d - 0.14), this.woodMat);
          screenTop.position.set(px, 1.42, 0);
          const screenBot = new THREE.Mesh(this.box(0.06, 0.14, d - 0.14), this.woodMat);
          screenBot.position.set(px, 0.13, 0);
          inner.add(screenWashi, screenTop, screenBot);
          for (let ri = 0; ri < 4; ri++) {
            const bar = new THREE.Mesh(this.box(0.036, 0.018, d - 0.2), this.hinokiMat);
            bar.position.set(px, 0.34 + ri * 0.28, 0);
            inner.add(bar);
          }
        }
        // Overhead wooden lintel beam linking the private booth frame
        const backLint = new THREE.Mesh(this.box(w - 0.14, 0.065, 0.065), this.woodMat);
        backLint.position.set(0, 1.45, -(d / 2 - 0.07));
        const frontLint = new THREE.Mesh(this.box(w - 0.14, 0.065, 0.065), this.woodMat);
        frontLint.position.set(0, 1.45, d / 2 - 0.07);
        inner.add(backLint, frontLint);

        // Dark-lacquer chabudai low table with brass corner accents & tea lantern
        const chabudai = new THREE.Mesh(this.box(1.18, 0.065, 0.76), this.mahoganyMat);
        chabudai.position.y = 0.45;
        chabudai.castShadow = true;
        chabudai.receiveShadow = true;
        const chabInlay = new THREE.Mesh(this.box(1.04, 0.01, 0.62), this.hinokiMat);
        chabInlay.position.y = 0.486;
        inner.add(chabudai, chabInlay);
        for (const lx of [-0.5, 0.5]) {
          for (const lz of [-0.3, 0.3]) {
            const leg = new THREE.Mesh(this.box(0.065, 0.37, 0.065), this.mahoganyMat);
            leg.position.set(lx, 0.25, lz);
            const cap = new THREE.Mesh(this.box(0.074, 0.04, 0.074), this.brassMat);
            cap.position.set(lx, 0.09, lz);
            inner.add(leg, cap);
          }
        }
        // Center mini brass table lantern + teapot
        const lantern = new THREE.Mesh(this.box(0.11, 0.16, 0.11), this.lampShadeAmber);
        lantern.position.set(0, 0.57, 0);
        const teapot = new THREE.Mesh(this.sph(0.055, 8, 6), this.castIronMat);
        teapot.scale.set(1, 0.78, 1);
        teapot.position.set(0.2, 0.535, 0.04);
        inner.add(lantern, teapot);

        // 4 tufted gold-bordered zabuton floor cushions matching Phase 6A anchors (+/-0.40, +/-0.72)
        for (const zx of [-0.4, 0.4]) {
          for (const zz of [-0.72, 0.72]) {
            const zRim = new THREE.Mesh(this.box(0.4, 0.042, 0.38), this.brassMat);
            zRim.position.set(zx, 0.098, zz);
            const zPad = new THREE.Mesh(this.box(0.36, 0.058, 0.34), zabutonMat);
            zPad.position.set(zx, 0.11, zz);
            const tuft = new THREE.Mesh(this.sph(0.016, 6, 6), this.brassMat);
            tuft.position.set(zx, 0.142, zz);
            inner.add(zRim, zPad, tuft);
          }
        }
        break;
      }

      case 'espresso_machine': {
        // High-Craft Italian Dual-Group Commercial Espresso Station (1x1)
        const cab = new THREE.Mesh(this.box(0.84, 0.78, 0.74), this.mahoganyMat);
        cab.position.y = 0.39;
        cab.castShadow = true;
        cab.receiveShadow = true;
        const door = new THREE.Mesh(this.box(0.7, 0.58, 0.025), this.woodMat);
        door.position.set(0, 0.38, 0.37);
        const handle = new THREE.Mesh(this.box(0.18, 0.025, 0.03), this.brassMat);
        handle.position.set(0, 0.62, 0.39);
        const marbleSlab = new THREE.Mesh(this.box(0.88, 0.05, 0.78), this.marbleMat);
        marbleSlab.position.y = 0.805;
        marbleSlab.receiveShadow = true;
        inner.add(cab, door, handle, marbleSlab);

        // La Marzocco style crimson-enamel & copper dual-group espresso machine
        const dripTray = new THREE.Mesh(this.box(0.64, 0.05, 0.44), this.chromeMat);
        dripTray.position.set(0, 0.855, 0.04);
        const boilerBody = new THREE.Mesh(this.box(0.62, 0.34, 0.34), this.enamelRedMat);
        boilerBody.position.set(0, 1.05, -0.06);
        boilerBody.castShadow = true;
        const copperCrown = new THREE.Mesh(this.box(0.64, 0.055, 0.36), this.copperMat);
        copperCrown.position.set(0, 1.24, -0.06);
        const cupRail = new THREE.Mesh(this.box(0.58, 0.04, 0.016), this.brassMat);
        cupRail.position.set(0, 1.29, 0.11);
        inner.add(dripTray, boilerBody, copperCrown, cupRail);

        // Twin chrome group heads + walnut-handled portafilters + pressure dial
        for (const gx of [-0.15, 0.15]) {
          const head = new THREE.Mesh(this.cyl(0.055, 0.048, 0.11, 10), this.chromeMat);
          head.position.set(gx, 1.06, 0.12);
          const pfHandle = new THREE.Mesh(this.cyl(0.014, 0.018, 0.14, 8), this.woodMat);
          pfHandle.rotation.x = Math.PI / 2;
          pfHandle.position.set(gx, 1.01, 0.21);
          const demitasse = new THREE.Mesh(this.cyl(0.028, 0.022, 0.05, 8), this.porcelainMat);
          demitasse.position.set(gx, 0.905, 0.12);
          const topCup = new THREE.Mesh(this.cyl(0.032, 0.026, 0.055, 8), this.porcelainMat);
          topCup.position.set(gx, 1.295, -0.06);
          inner.add(head, pfHandle, demitasse, topCup);
        }
        const gaugeRim = new THREE.Mesh(this.cyl(0.042, 0.042, 0.022, 10), this.brassMat);
        gaugeRim.rotation.x = Math.PI / 2;
        gaugeRim.position.set(0, 1.15, 0.115);
        const gaugeFace = new THREE.Mesh(this.cyl(0.032, 0.032, 0.025, 10), this.porcelainMat);
        gaugeFace.rotation.x = Math.PI / 2;
        gaugeFace.position.set(0, 1.15, 0.117);
        const steamWand = new THREE.Mesh(this.cyl(0.008, 0.008, 0.18, 6), this.chromeMat);
        steamWand.position.set(0.28, 0.99, 0.14);
        steamWand.rotation.z = -0.25;
        const pitcher = new THREE.Mesh(this.cyl(0.036, 0.042, 0.095, 8), this.steelMat);
        pitcher.position.set(0.32, 0.878, 0.18);
        const statusLed = new THREE.Mesh(this.sph(0.014, 6, 6), this.lampBulbMat);
        statusLed.position.set(-0.26, 1.17, 0.116);
        inner.add(gaugeRim, gaugeFace, steamWand, pitcher, statusLed);
        break;
      }

      case 'brick_pizza_oven': {
        // Wood-Fired Domed Brick Hearth Oven (2x1) with Firewood Alcove, Live Ember Glow & Flue Chimney
        const terracottaMat = this.mat('p6c_brick_terracotta', () =>
          new THREE.MeshStandardMaterial({ color: 0xa1442c, roughness: 0.78, metalness: 0.04 })
        );
        const mortarMat = this.mat('p6c_stone_mortar', () =>
          new THREE.MeshStandardMaterial({ color: 0xd6cab8, roughness: 0.85 })
        );
        const logMat = this.mat('p6c_firewood_log', () =>
          new THREE.MeshStandardMaterial({ color: 0x6b472a, roughness: 0.9 })
        );

        // Masonry hearth base with recessed firewood alcove
        const baseBack = new THREE.Mesh(this.box(w - 0.12, 0.78, 0.42), mortarMat);
        baseBack.position.set(0, 0.39, -0.22);
        baseBack.castShadow = true;
        for (const px of [-(w / 2 - 0.2), w / 2 - 0.2]) {
          const pier = new THREE.Mesh(this.box(0.26, 0.78, 0.84), mortarMat);
          pier.position.set(px, 0.39, 0);
          pier.castShadow = true;
          inner.add(pier);
        }
        const hearthSlab = new THREE.Mesh(this.box(w - 0.06, 0.09, 0.9), this.graniteMat);
        hearthSlab.position.set(0, 0.825, 0.01);
        hearthSlab.castShadow = true;
        hearthSlab.receiveShadow = true;
        inner.add(baseBack, hearthSlab);

        // Stacked split oak logs in firewood alcove
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 5; col++) {
            const log = new THREE.Mesh(this.cyl(0.052, 0.056, 0.36, 6), logMat);
            log.rotation.x = Math.PI / 2;
            log.position.set(-0.34 + col * 0.17, 0.12 + row * 0.11, 0.12);
            inner.add(log);
          }
        }

        // Terracotta brick dome + arch surround + glowing hearth mouth
        const dome = new THREE.Mesh(this.sph(0.68, 12, 8), terracottaMat);
        dome.scale.set(1.22, 0.92, 0.68);
        dome.position.set(0, 0.87, -0.02);
        dome.castShadow = true;
        const mouthHood = new THREE.Mesh(this.box(0.74, 0.48, 0.28), terracottaMat);
        mouthHood.position.set(0, 1.11, 0.28);
        const fireBox = new THREE.Mesh(this.box(0.54, 0.34, 0.16), this.castIronMat);
        fireBox.position.set(0, 1.04, 0.36);
        const emberBed = new THREE.Mesh(this.box(0.46, 0.06, 0.12), this.ovenGlowMat);
        emberBed.position.set(0, 0.91, 0.39);
        const flame1 = new THREE.Mesh(this.sph(0.085, 6, 6), this.stoveFlameMat);
        flame1.scale.set(1.1, 1.4, 0.7);
        flame1.position.set(-0.08, 1.01, 0.4);
        const flame2 = new THREE.Mesh(this.sph(0.07, 6, 6), this.lampBulbMat);
        flame2.scale.set(0.9, 1.35, 0.7);
        flame2.position.set(0.1, 0.99, 0.4);
        inner.add(dome, mouthHood, fireBox, emberBed, flame1, flame2);

        // Stainless chimney flue pipe with brass damper band + wooden pizza peel leaning on right
        const chimney = new THREE.Mesh(this.cyl(0.12, 0.135, 0.88, 10), this.darkSteelMat);
        chimney.position.set(0, 1.72, 0.16);
        chimney.castShadow = true;
        const damperBand = new THREE.Mesh(this.cyl(0.138, 0.138, 0.055, 10), this.brassMat);
        damperBand.position.set(0, 1.56, 0.16);
        const peelPaddle = new THREE.Mesh(this.box(0.24, 0.02, 0.28), this.oakMat);
        peelPaddle.position.set(w / 2 - 0.16, 0.885, 0.28);
        const peelHandle = new THREE.Mesh(this.cyl(0.014, 0.014, 0.46, 6), this.oakMat);
        peelHandle.rotation.z = 0.22;
        peelHandle.position.set(w / 2 - 0.02, 0.65, 0.36);
        inner.add(chimney, damperBand, peelPaddle, peelHandle);
        break;
      }

      case 'pastry_showcase': {
        // Parisian Curved-Glass Refrigerated Patisserie Showcase (2x1) with Multi-Tier Sculpted Desserts
        const creamPlinthMat = this.mat('p6c_pastry_cream', () =>
          new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.38, metalness: 0.05 })
        );
        const plinth = new THREE.Mesh(this.box(w - 0.1, 0.54, 0.78), creamPlinthMat);
        plinth.position.y = 0.27;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        const brassKick = new THREE.Mesh(this.box(w - 0.08, 0.06, 0.8), this.brassMat);
        brassKick.position.y = 0.03;
        const brassBelt = new THREE.Mesh(this.box(w - 0.08, 0.032, 0.8), this.brassMat);
        brassBelt.position.y = 0.54;
        const deck = new THREE.Mesh(this.box(w - 0.14, 0.03, 0.72), this.marbleMat);
        deck.position.y = 0.57;
        inner.add(plinth, brassKick, brassBelt, deck);

        // Glass vitrine enclosure + warm LED ceiling light bar + 2 display tiers
        const glassCase = new THREE.Mesh(this.box(w - 0.12, 0.68, 0.72), this.glassMat);
        glassCase.position.y = 0.92;
        const topRail = new THREE.Mesh(this.box(w - 0.1, 0.04, 0.74), this.brassMat);
        topRail.position.y = 1.27;
        const ledBar = new THREE.Mesh(this.box(w - 0.24, 0.025, 0.06), this.hoodLedMat);
        ledBar.position.set(0, 1.23, 0.12);
        const midShelf = new THREE.Mesh(this.box(w - 0.2, 0.02, 0.54), this.glassMat);
        midShelf.position.set(0, 0.92, -0.02);
        inner.add(glassCase, topRail, ledBar, midShelf);

        // 8 colorful sculpted French pastries across 2 tiers
        const cakePalette = [0xf28fa6, 0x5c3322, 0xf2cb5c, 0x76a85c, 0xf7e7ce, 0xd84c5c, 0xc78942, 0xa864c4];
        for (let ci = 0; ci < 8; ci++) {
          const tier = ci < 4 ? 0 : 1;
          const idx = ci % 4;
          const cx = -0.62 + idx * 0.41;
          const cy = tier === 0 ? 0.61 : 0.955;
          const cz = tier === 0 ? 0.08 : -0.04;
          const tray = new THREE.Mesh(this.cyl(0.11, 0.11, 0.012, 10), this.porcelainMat);
          tray.position.set(cx, cy, cz);
          const cakeMat = this.mat(`p6c_cake_${ci}`, () =>
            new THREE.MeshStandardMaterial({ color: cakePalette[ci], roughness: 0.42 })
          );
          const cake = new THREE.Mesh(this.cyl(0.085, 0.09, 0.095, 10), cakeMat);
          cake.position.set(cx, cy + 0.055, cz);
          const berry = new THREE.Mesh(this.sph(0.022, 6, 6), this.enamelRedMat);
          berry.position.set(cx, cy + 0.115, cz);
          inner.add(tray, cake, berry);
        }
        break;
      }

      case 'wine_cellar_rack': {
        // Boutique 1x1 Temperature-Controlled Sommelier Wine Display Cabinet
        const frame = new THREE.Mesh(this.box(0.82, 1.82, 0.68), this.mahoganyMat);
        frame.position.y = 0.91;
        frame.castShadow = true;
        frame.receiveShadow = true;
        const cavity = new THREE.Mesh(this.box(0.7, 1.56, 0.56), this.darkSteelMat);
        cavity.position.set(0, 0.92, 0.05);
        const crown = new THREE.Mesh(this.box(0.88, 0.07, 0.74), this.woodMat);
        crown.position.y = 1.84;
        const brassTrim = new THREE.Mesh(this.box(0.85, 0.03, 0.71), this.brassMat);
        brassTrim.position.y = 1.79;
        const glassDoor = new THREE.Mesh(this.box(0.72, 1.56, 0.025), this.glassMat);
        glassDoor.position.set(0, 0.92, 0.345);
        const doorHandle = new THREE.Mesh(this.cyl(0.012, 0.012, 0.48, 8), this.brassMat);
        doorHandle.position.set(0.31, 0.95, 0.375);
        const tempDisplay = new THREE.Mesh(this.box(0.18, 0.045, 0.02), this.posScreenMat);
        tempDisplay.position.set(0, 1.73, 0.345);
        const warmGlow = new THREE.Mesh(this.box(0.62, 0.02, 0.06), this.hoodLedMat);
        warmGlow.position.set(0, 1.67, 0.14);
        inner.add(frame, cavity, crown, brassTrim, glassDoor, doorHandle, tempDisplay, warmGlow);

        // 4 oak bottle shelves holding 12 horizontal vintage bottles with gold foil necks
        const bottleGreenMat = this.mat('p6c_wine_bottle_g', () =>
          new THREE.MeshStandardMaterial({ color: 0x1b4228, roughness: 0.2, metalness: 0.1 })
        );
        const bottleBurgMat = this.mat('p6c_wine_bottle_b', () =>
          new THREE.MeshStandardMaterial({ color: 0x3b121c, roughness: 0.2, metalness: 0.1 })
        );
        for (let row = 0; row < 4; row++) {
          const sy = 0.32 + row * 0.35;
          const shelf = new THREE.Mesh(this.box(0.66, 0.026, 0.44), this.oakMat);
          shelf.position.set(0, sy, 0.04);
          inner.add(shelf);
          for (let bi = 0; bi < 3; bi++) {
            const bx = -0.2 + bi * 0.2;
            const bMat = (row + bi) % 2 === 0 ? bottleGreenMat : bottleBurgMat;
            const bBody = new THREE.Mesh(this.cyl(0.036, 0.036, 0.26, 8), bMat);
            bBody.rotation.x = Math.PI / 2;
            bBody.position.set(bx, sy + 0.052, 0.04);
            const foil = new THREE.Mesh(this.cyl(0.016, 0.018, 0.07, 6), this.brassMat);
            foil.rotation.x = Math.PI / 2;
            foil.position.set(bx, sy + 0.052, 0.2);
            inner.add(bBody, foil);
          }
        }
        break;
      }

      case 'umbrella_stand': {
        // Refined European Brass & Mahogany Entryway Umbrella Stand with Drip Pan & 3 Folded Umbrellas (1x1)
        const plinth = new THREE.Mesh(this.cyl(0.24, 0.27, 0.06, 10), this.mahoganyMat);
        plinth.position.y = 0.03;
        plinth.castShadow = true;
        const dripPan = new THREE.Mesh(this.cyl(0.21, 0.19, 0.045, 10), this.brassMat);
        dripPan.position.y = 0.075;
        const midRing = new THREE.Mesh(this.torus(0.2, 0.015, 6, 12), this.brassMat);
        midRing.rotation.x = Math.PI / 2;
        midRing.position.y = 0.42;
        const topRing = new THREE.Mesh(this.torus(0.21, 0.018, 6, 12), this.brassMat);
        topRing.rotation.x = Math.PI / 2;
        topRing.position.y = 0.72;
        inner.add(plinth, dripPan, midRing, topRing);

        for (let ri = 0; ri < 4; ri++) {
          const ang = (ri * Math.PI) / 2 + Math.PI / 4;
          const rod = new THREE.Mesh(this.cyl(0.013, 0.013, 0.68, 6), this.brassMat);
          rod.position.set(Math.cos(ang) * 0.2, 0.4, Math.sin(ang) * 0.2);
          const finial = new THREE.Mesh(this.sph(0.022, 6, 6), this.brassMat);
          finial.position.set(Math.cos(ang) * 0.2, 0.75, Math.sin(ang) * 0.2);
          inner.add(rod, finial);
        }

        // 3 folded umbrellas with curved wood J-handles
        const umbSpecs = [
          { x: -0.06, z: 0.04, tiltX: 0.1, tiltZ: 0.12, color: 0x8f242c },
          { x: 0.07, z: -0.03, tiltX: -0.09, tiltZ: -0.1, color: 0x203b66 },
          { x: -0.01, z: -0.07, tiltX: -0.11, tiltZ: 0.05, color: 0x25573c },
        ];
        umbSpecs.forEach((u, idx) => {
          const uMat = this.mat(`p6c_umb_${idx}`, () =>
            new THREE.MeshStandardMaterial({ color: u.color, roughness: 0.65 })
          );
          const uGroup = new THREE.Group();
          uGroup.position.set(u.x, 0.09, u.z);
          uGroup.rotation.set(u.tiltX, idx * 1.1, u.tiltZ);
          const canopy = new THREE.Mesh(this.cyl(0.032, 0.016, 0.68, 8), uMat);
          canopy.position.y = 0.36;
          const strap = new THREE.Mesh(this.cyl(0.035, 0.035, 0.028, 8), this.brassMat);
          strap.position.y = 0.45;
          const shaft = new THREE.Mesh(this.cyl(0.01, 0.01, 0.16, 6), this.woodMat);
          shaft.position.y = 0.76;
          const hook = new THREE.Mesh(this.torus(0.04, 0.012, 6, 10), this.woodMat);
          hook.position.set(0.04, 0.84, 0);
          uGroup.add(canopy, strap, shaft, hook);
          inner.add(uGroup);
        });
        break;
      }

      case 'menu_chalkboard': {
        // Vintage Parisian A-Frame Sidewalk Chalkboard Menu Stand with Chalk Ledge & Handwritten Lines (1x1)
        const slateMat = this.mat('p6c_chalk_slate', () =>
          new THREE.MeshStandardMaterial({ color: 0x1d2326, roughness: 0.9, metalness: 0.02 })
        );
        const chalkMat = this.mat('p6c_chalk_white', () =>
          new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.85, emissive: 0xeee8d5, emissiveIntensity: 0.12 })
        );
        for (const side of [-1, 1]) {
          const panel = new THREE.Group();
          panel.position.set(0, 0.62, side * 0.16);
          panel.rotation.x = side * -0.18;
          const frame = new THREE.Mesh(this.box(0.68, 1.18, 0.045), this.mahoganyMat);
          frame.castShadow = true;
          const slate = new THREE.Mesh(this.box(0.56, 0.96, 0.052), slateMat);
          slate.position.y = 0.04;
          const legL = new THREE.Mesh(this.box(0.055, 0.22, 0.05), this.mahoganyMat);
          legL.position.set(-0.29, -0.62, 0);
          const legR = new THREE.Mesh(this.box(0.055, 0.22, 0.05), this.mahoganyMat);
          legR.position.set(0.29, -0.62, 0);
          panel.add(frame, slate, legL, legR);

          // Chalk header, golden star doodle & menu text strokes on front (+Z) and back (-Z)
          const fz = side * 0.029;
          const headerLine = new THREE.Mesh(this.box(0.36, 0.032, 0.008), this.butterGoldMat);
          headerLine.position.set(0, 0.38, fz);
          const ruleLine = new THREE.Mesh(this.box(0.44, 0.012, 0.008), chalkMat);
          ruleLine.position.set(0, 0.3, fz);
          panel.add(headerLine, ruleLine);
          for (let li = 0; li < 5; li++) {
            const lw = li % 2 === 0 ? 0.38 : 0.3;
            const line = new THREE.Mesh(this.box(lw, 0.018, 0.008), chalkMat);
            line.position.set(-0.02, 0.18 - li * 0.11, fz);
            panel.add(line);
          }
          if (side === 1) {
            const ledge = new THREE.Mesh(this.box(0.52, 0.025, 0.055), this.woodMat);
            ledge.position.set(0, -0.45, 0.04);
            const chalkStick = new THREE.Mesh(this.cyl(0.009, 0.009, 0.08, 6), chalkMat);
            chalkStick.rotation.z = Math.PI / 2;
            chalkStick.position.set(-0.1, -0.43, 0.05);
            panel.add(ledge, chalkStick);
          }
          inner.add(panel);
        }
        // Brass top hinge bar & side stabilizer chain
        const topHinge = new THREE.Mesh(this.cyl(0.018, 0.018, 0.68, 8), this.brassMat);
        topHinge.rotation.z = Math.PI / 2;
        topHinge.position.set(0, 1.21, 0);
        for (const sx of [-0.33, 0.33]) {
          const strut = new THREE.Mesh(this.box(0.016, 0.016, 0.44), this.brassMat);
          strut.position.set(sx, 0.34, 0);
          inner.add(strut);
        }
        inner.add(topHinge);
        break;
      }

      case 'host_podium': {
        // 5-Star Maître d' Reception Podium with Marble Plinth, Fluted Mahogany Column, Reservation Ledger & Brass Lamp (1x1)
        const plinth = new THREE.Mesh(this.box(0.76, 0.08, 0.68), this.marbleMat);
        plinth.position.y = 0.04;
        plinth.castShadow = true;
        const body = new THREE.Mesh(this.box(0.66, 0.96, 0.56), this.mahoganyMat);
        body.position.y = 0.56;
        body.castShadow = true;
        body.receiveShadow = true;
        const frontInset = new THREE.Mesh(this.box(0.5, 0.72, 0.028), this.woodMat);
        frontInset.position.set(0, 0.56, 0.28);
        const brassCrest = new THREE.Mesh(this.cyl(0.08, 0.08, 0.02, 10), this.brassMat);
        brassCrest.rotation.x = Math.PI / 2;
        brassCrest.position.set(0, 0.72, 0.295);
        const brassBelt = new THREE.Mesh(this.box(0.7, 0.032, 0.6), this.brassMat);
        brassBelt.position.y = 1.03;
        const deskTop = new THREE.Mesh(this.box(0.76, 0.055, 0.64), this.woodMat);
        deskTop.position.set(0, 1.08, 0);
        deskTop.rotation.x = 0.14;
        deskTop.castShadow = true;
        const bookLip = new THREE.Mesh(this.box(0.72, 0.035, 0.025), this.brassMat);
        bookLip.position.set(0, 1.14, 0.3);
        inner.add(plinth, body, frontInset, brassCrest, brassBelt, deskTop, bookLip);

        // Open reservation book + brass service bell + compact banker lamp
        const bookCover = new THREE.Mesh(this.box(0.42, 0.022, 0.3), this.leatherMat);
        bookCover.position.set(-0.04, 1.12, 0.02);
        bookCover.rotation.x = 0.14;
        const pages = new THREE.Mesh(this.box(0.38, 0.026, 0.26), this.porcelainMat);
        pages.position.set(-0.04, 1.132, 0.02);
        pages.rotation.x = 0.14;
        const bellBase = new THREE.Mesh(this.cyl(0.045, 0.052, 0.035, 10), this.brassMat);
        bellBase.position.set(0.24, 1.115, 0.12);
        const bellDome = new THREE.Mesh(this.sph(0.038, 8, 6), this.brassMat);
        bellDome.position.set(0.24, 1.135, 0.12);
        inner.add(bookCover, pages, bellBase, bellDome);
        this.addTableLamp(inner, 0.24, 1.07, -0.15, this.lampShadeGreen);
        break;
      }

      case 'coat_rack_stand': {
        // Classic Turned Walnut & Brass Bentwood Coat Rack with Draped Scarf & Trilby Hat (1x1)
        const baseHub = new THREE.Mesh(this.cyl(0.06, 0.08, 0.12, 10), this.mahoganyMat);
        baseHub.position.y = 0.08;
        inner.add(baseHub);
        for (let li = 0; li < 4; li++) {
          const ang = (li * Math.PI) / 2 + Math.PI / 4;
          const leg = new THREE.Mesh(this.box(0.045, 0.055, 0.32), this.mahoganyMat);
          leg.position.set(Math.sin(ang) * 0.15, 0.05, Math.cos(ang) * 0.15);
          leg.rotation.y = ang;
          const footCap = new THREE.Mesh(this.sph(0.028, 6, 6), this.brassMat);
          footCap.position.set(Math.sin(ang) * 0.29, 0.028, Math.cos(ang) * 0.29);
          inner.add(leg, footCap);
        }
        const pole = new THREE.Mesh(this.cyl(0.028, 0.042, 1.66, 10), this.woodMat);
        pole.position.y = 0.92;
        pole.castShadow = true;
        const midRing = new THREE.Mesh(this.torus(0.055, 0.014, 6, 10), this.brassMat);
        midRing.rotation.x = Math.PI / 2;
        midRing.position.y = 0.98;
        const crownCollar = new THREE.Mesh(this.cyl(0.052, 0.04, 0.08, 10), this.brassMat);
        crownCollar.position.y = 1.66;
        const crownKnob = new THREE.Mesh(this.sph(0.048, 8, 6), this.brassMat);
        crownKnob.position.y = 1.78;
        inner.add(pole, midRing, crownCollar, crownKnob);

        // 6 curved brass hooks
        for (let hi = 0; hi < 6; hi++) {
          const ang = (hi * Math.PI * 2) / 6;
          const hookArm = new THREE.Mesh(this.cyl(0.009, 0.011, 0.16, 6), this.brassMat);
          hookArm.position.set(Math.cos(ang) * 0.09, 1.68, Math.sin(ang) * 0.09);
          hookArm.rotation.z = -Math.cos(ang) * 0.9;
          hookArm.rotation.x = Math.sin(ang) * 0.9;
          const tip = new THREE.Mesh(this.sph(0.018, 6, 6), this.brassMat);
          tip.position.set(Math.cos(ang) * 0.15, 1.73, Math.sin(ang) * 0.15);
          inner.add(hookArm, tip);
        }

        // Draped camel scarf + dark trilby hat accent
        const scarfMat = this.mat('p6c_camel_scarf', () =>
          new THREE.MeshStandardMaterial({ color: 0xc99a64, roughness: 0.8 })
        );
        const scarf = new THREE.Mesh(this.box(0.09, 0.56, 0.055), scarfMat);
        scarf.position.set(0.11, 1.4, 0.06);
        scarf.rotation.z = 0.08;
        const hatMat = this.mat('p6c_trilby_hat', () =>
          new THREE.MeshStandardMaterial({ color: 0x2b2930, roughness: 0.78 })
        );
        const hatBrim = new THREE.Mesh(this.cyl(0.13, 0.13, 0.018, 10), hatMat);
        hatBrim.position.set(-0.08, 1.76, -0.05);
        hatBrim.rotation.z = 0.35;
        const hatCrown = new THREE.Mesh(this.cyl(0.075, 0.09, 0.095, 10), hatMat);
        hatCrown.position.set(-0.1, 1.81, -0.06);
        hatCrown.rotation.z = 0.35;
        inner.add(scarf, hatBrim, hatCrown);
        break;
      }

      case 'vintage_jukebox': {
        // 1950s Glowing Amber & Crimson Neon Wurlitzer Jukebox with Vinyl Window & Chrome Grille (1x1)
        const base = new THREE.Mesh(this.box(0.84, 0.12, 0.68), this.castIronMat);
        base.position.y = 0.06;
        const cabinet = new THREE.Mesh(this.box(0.76, 1.24, 0.58), this.mahoganyMat);
        cabinet.position.y = 0.72;
        cabinet.castShadow = true;
        cabinet.receiveShadow = true;
        const archDome = new THREE.Mesh(this.cyl(0.38, 0.38, 0.56, 12), this.mahoganyMat);
        archDome.rotation.x = Math.PI / 2;
        archDome.position.set(0, 1.32, 0);
        archDome.castShadow = true;
        // Glowing outer amber neon arch + twin side pilasters
        const neonArch = new THREE.Mesh(this.torus(0.39, 0.034, 6, 14), this.stoveFlameMat);
        neonArch.position.set(0, 1.32, 0.28);
        inner.add(base, cabinet, archDome, neonArch);

        for (const sx of [-0.36, 0.36]) {
          const tube = new THREE.Mesh(this.cyl(0.034, 0.034, 1.18, 8), this.lampShadeAmber);
          tube.position.set(sx, 0.72, 0.28);
          const cap = new THREE.Mesh(this.cyl(0.044, 0.044, 0.055, 8), this.chromeMat);
          cap.position.set(sx, 0.14, 0.28);
          const accent = new THREE.Mesh(this.box(0.024, 0.76, 0.03), this.hkNeonPinkMat);
          accent.position.set(sx * 0.86, 0.68, 0.295);
          inner.add(tube, cap, accent);
        }

        // Glass vinyl chamber + 45rpm record + song-title panel + chrome speaker louvers
        const glassWin = new THREE.Mesh(this.cyl(0.28, 0.28, 0.06, 12), this.glassMat);
        glassWin.rotation.x = Math.PI / 2;
        glassWin.position.set(0, 1.3, 0.28);
        const vinyl = new THREE.Mesh(this.cyl(0.16, 0.16, 0.02, 12), this.castIronMat);
        vinyl.rotation.x = Math.PI / 2;
        vinyl.position.set(0, 1.3, 0.24);
        const label = new THREE.Mesh(this.cyl(0.055, 0.055, 0.024, 8), this.enamelRedMat);
        label.rotation.x = Math.PI / 2;
        label.position.set(0, 1.3, 0.242);
        const selectorBar = new THREE.Mesh(this.box(0.54, 0.13, 0.07), this.lampBulbMat);
        selectorBar.position.set(0, 0.94, 0.295);
        const buttonDeck = new THREE.Mesh(this.box(0.58, 0.07, 0.09), this.chromeMat);
        buttonDeck.position.set(0, 0.82, 0.305);
        const speakerCloth = new THREE.Mesh(this.box(0.5, 0.54, 0.035), this.enamelRedMat);
        speakerCloth.position.set(0, 0.45, 0.29);
        inner.add(glassWin, vinyl, label, selectorBar, buttonDeck, speakerCloth);

        for (let gi = -2; gi <= 2; gi++) {
          const fin = new THREE.Mesh(this.box(0.02, 0.5, 0.025), this.chromeMat);
          fin.position.set(gi * 0.09, 0.45, 0.312);
          inner.add(fin);
        }
        break;
      }

      case 'neon_hk_sign': {
        // Freestanding Hong Kong Neon Sign Display with Cyan & Magenta Tubes (1x1)
        const base = new THREE.Mesh(this.box(0.76, 0.1, 0.46), this.castIronMat);
        base.position.y = 0.05;
        base.castShadow = true;
        for (const sx of [-0.32, 0.32]) {
          const pole = new THREE.Mesh(this.cyl(0.022, 0.026, 1.72, 8), this.darkSteelMat);
          pole.position.set(sx, 0.92, 0);
          pole.castShadow = true;
          inner.add(pole);
        }
        const backing = new THREE.Mesh(this.box(0.74, 1.02, 0.07), this.darkSteelMat);
        backing.position.set(0, 1.24, 0);
        backing.castShadow = true;
        const borderTop = new THREE.Mesh(this.box(0.78, 0.045, 0.06), this.hkNeonCyanMat);
        borderTop.position.set(0, 1.74, 0.045);
        const borderBot = new THREE.Mesh(this.box(0.78, 0.045, 0.06), this.hkNeonCyanMat);
        borderBot.position.set(0, 0.74, 0.045);
        const borderL = new THREE.Mesh(this.box(0.045, 1.02, 0.06), this.hkNeonCyanMat);
        borderL.position.set(-0.37, 1.24, 0.045);
        const borderR = new THREE.Mesh(this.box(0.045, 1.02, 0.06), this.hkNeonCyanMat);
        borderR.position.set(0.37, 1.24, 0.045);
        // Sculpted pink/amber neon noodle bowl & HK character strokes
        const bowlArc = new THREE.Mesh(this.cyl(0.18, 0.1, 0.05, 10), this.hkNeonPinkMat);
        bowlArc.rotation.x = Math.PI / 2;
        bowlArc.position.set(0, 1.02, 0.055);
        const stroke1 = new THREE.Mesh(this.box(0.46, 0.07, 0.05), this.hkNeonPinkMat);
        stroke1.position.set(0, 1.52, 0.055);
        const stroke2 = new THREE.Mesh(this.box(0.36, 0.07, 0.05), this.lampBulbMat);
        stroke2.position.set(0, 1.32, 0.055);
        const steam1 = new THREE.Mesh(this.box(0.04, 0.18, 0.04), this.hkNeonCyanMat);
        steam1.position.set(-0.08, 1.18, 0.055);
        const steam2 = new THREE.Mesh(this.box(0.04, 0.18, 0.04), this.hkNeonCyanMat);
        steam2.position.set(0.08, 1.18, 0.055);
        inner.add(base, backing, borderTop, borderBot, borderL, borderR, bowlArc, stroke1, stroke2, steam1, steam2);
        break;
      }

      case 'paper_lantern_stand': {
        // Traditional Kyoto Hinoki Lattice Andon Floor Lantern Stand with Warm Washi Glow (1x1)
        const base = new THREE.Mesh(this.box(0.48, 0.07, 0.48), this.woodMat);
        base.position.y = 0.055;
        base.castShadow = true;
        for (const fx of [-0.19, 0.19]) {
          for (const fz of [-0.19, 0.19]) {
            const foot = new THREE.Mesh(this.box(0.06, 0.04, 0.06), this.mahoganyMat);
            foot.position.set(fx, 0.02, fz);
            const post = new THREE.Mesh(this.box(0.036, 1.24, 0.036), this.hinokiMat);
            post.position.set(fx * 0.88, 0.69, fz * 0.88);
            post.castShadow = true;
            inner.add(foot, post);
          }
        }
        // Glowing washi paper shade column + warm core bulb
        const washiCol = new THREE.Mesh(this.box(0.31, 1.06, 0.31), this.lampShadeAmber);
        washiCol.position.y = 0.68;
        const innerBulb = new THREE.Mesh(this.sph(0.09, 8, 6), this.lampBulbMat);
        innerBulb.position.y = 0.72;
        inner.add(base, washiCol, innerBulb);

        // Horizontal kumiko wooden lattice slats around all 4 sides
        for (let si = 0; si < 5; si++) {
          const sy = 0.28 + si * 0.21;
          const ring = new THREE.Mesh(this.box(0.36, 0.02, 0.36), this.hinokiMat);
          ring.position.y = sy;
          inner.add(ring);
        }
        // Overhanging wooden eave cap + brass finial
        const capLower = new THREE.Mesh(this.box(0.5, 0.045, 0.5), this.woodMat);
        capLower.position.y = 1.32;
        const capUpper = new THREE.Mesh(this.box(0.36, 0.045, 0.36), this.mahoganyMat);
        capUpper.position.y = 1.365;
        const finial = new THREE.Mesh(this.sph(0.032, 6, 6), this.brassMat);
        finial.position.y = 1.41;
        inner.add(capLower, capUpper, finial);
        break;
      }

      case 'koi_aquarium': {
        // Serene 2x1 Illuminated Blue-Teal Koi Aquascape Tank on Walnut Cabinet
        const cab = new THREE.Mesh(this.box(w - 0.1, 0.68, 0.74), this.mahoganyMat);
        cab.position.y = 0.34;
        cab.castShadow = true;
        cab.receiveShadow = true;
        const brassKick = new THREE.Mesh(this.box(w - 0.08, 0.05, 0.76), this.brassMat);
        brassKick.position.y = 0.025;
        for (const dx of [-w * 0.23, w * 0.23]) {
          const door = new THREE.Mesh(this.box(w * 0.4, 0.52, 0.025), this.woodMat);
          door.position.set(dx, 0.35, 0.37);
          const pull = new THREE.Mesh(this.box(0.12, 0.02, 0.025), this.brassMat);
          pull.position.set(dx, 0.54, 0.39);
          inner.add(door, pull);
        }
        // Glowing cerulean water volume & crystal glass front/back
        const waterCore = new THREE.Mesh(this.box(w - 0.18, 0.76, 0.58), this.aquariumMat);
        waterCore.position.y = 1.08;
        const glassTank = new THREE.Mesh(this.box(w - 0.12, 0.82, 0.68), this.glassMat);
        glassTank.position.y = 1.09;
        const canopy = new THREE.Mesh(this.box(w - 0.08, 0.09, 0.74), this.mahoganyMat);
        canopy.position.y = 1.54;
        canopy.castShadow = true;
        const ledStrip = new THREE.Mesh(this.box(w - 0.28, 0.025, 0.08), this.hkNeonCyanMat);
        ledStrip.position.y = 1.485;
        // Brass vertical corner frames
        for (const cx of [-(w / 2 - 0.07), w / 2 - 0.07]) {
          for (const cz of [-0.33, 0.33]) {
            const corner = new THREE.Mesh(this.box(0.032, 0.84, 0.032), this.brassMat);
            corner.position.set(cx, 1.09, cz);
            inner.add(corner);
          }
        }
        inner.add(cab, brassKick, waterCore, glassTank, canopy, ledStrip);

        // Aquascape river gravel, stones, aquatic plants & 4 sculpted tricolor Koi fish
        const bed = new THREE.Mesh(this.box(w - 0.2, 0.07, 0.56), this.gravelMat);
        bed.position.y = 0.72;
        inner.add(bed);
        for (const rx of [-0.52, 0.08, 0.58]) {
          const rock = new THREE.Mesh(this.sph(0.11, 7, 5), this.graniteMat);
          rock.scale.set(1.3, 0.7, 0.9);
          rock.position.set(rx, 0.78, -0.08);
          const fern = new THREE.Mesh(this.cyl(0.03, 0.06, 0.32, 6), this.plantMat);
          fern.position.set(rx + 0.14, 0.9, -0.14);
          inner.add(rock, fern);
        }
        const koiSpecs = [
          { x: -0.46, y: 1.18, z: 0.12, rot: 0.2, color: 0xf46036 },
          { x: -0.04, y: 1.02, z: 0.16, rot: -0.15, color: 0xf7f3e8 },
          { x: 0.38, y: 1.24, z: 0.1, rot: Math.PI - 0.2, color: 0xf4b942 },
          { x: 0.18, y: 0.94, z: -0.05, rot: 0.1, color: 0xe64539 },
        ];
        koiSpecs.forEach((k, idx) => {
          const kMat = this.mat(`p6c_koi_${idx}`, () =>
            new THREE.MeshStandardMaterial({ color: k.color, roughness: 0.3, emissive: k.color, emissiveIntensity: 0.18 })
          );
          const body = new THREE.Mesh(this.sph(0.055, 8, 6), kMat);
          body.scale.set(2.1, 0.72, 0.62);
          body.position.set(k.x, k.y, k.z);
          body.rotation.y = k.rot;
          const tail = new THREE.Mesh(this.box(0.08, 0.065, 0.015), this.porcelainMat);
          tail.position.set(k.x - Math.cos(k.rot) * 0.12, k.y, k.z + Math.sin(k.rot) * 0.12);
          tail.rotation.y = k.rot;
          inner.add(body, tail);
        });
        break;
      }
    }

    if (!SKIP_CONTACT_AO_TYPES.has(item.type)) {
      const aoMesh = new THREE.Mesh(this.contactAoGeo, this.contactAoMat);
      aoMesh.rotation.x = -Math.PI / 2;
      aoMesh.position.set(0, 0.008, 0);
      aoMesh.scale.set(w + 0.14, d + 0.14, 1);
      aoMesh.renderOrder = 1;
      aoMesh.userData.isContactAo = true;
      aoMesh.raycast = () => {};
      inner.add(aoMesh);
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
    const ghostMat = valid ? this.ghostValidMat : this.ghostInvalidMat;
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.userData.isContactAo) {
          mesh.visible = false;
          return;
        }
        if (mesh.material && !Array.isArray(mesh.material) && !this.sharedResources.has(mesh.material)) {
          mesh.material.dispose();
        }
        mesh.material = ghostMat;
        mesh.userData.isGhostBody = true;
        mesh.castShadow = false;
      }
    });

    // Crisp bright 3D Front-Direction Arrow pointing toward local +Z (front of object)!
    const arrowGroup = new THREE.Group();
    const outlineMat = this.arrowOutlineMat;
    const arrowMat = valid ? this.arrowValidMat : this.arrowInvalidMat;

    const frontEdgeZ = depth / 2 + 0.14;
    // Dark outline base (renderOrder 24 — always drawn UNDER the golden arrow!)
    const shaftOutline = new THREE.Mesh(this.box(0.24, 0.04, 0.48), outlineMat);
    shaftOutline.position.set(0, 0.12, frontEdgeZ + 0.18);
    shaftOutline.renderOrder = 24;

    const headOutline = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.54, 4), outlineMat);
    headOutline.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    headOutline.scale.set(1, 1, 0.25);
    headOutline.position.set(0, 0.12, frontEdgeZ + 0.58);
    headOutline.renderOrder = 24;

    // Bright golden arrow core (renderOrder 26 — always drawn cleanly ON TOP!)
    const shaft = new THREE.Mesh(this.box(0.15, 0.06, 0.42), arrowMat);
    shaft.position.set(0, 0.15, frontEdgeZ + 0.18);
    shaft.renderOrder = 26;
    shaft.userData.isGhostArrowCore = true;

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 4), arrowMat);
    head.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    head.scale.set(1, 1, 0.28);
    head.position.set(0, 0.15, frontEdgeZ + 0.56);
    head.renderOrder = 26;
    head.userData.isGhostArrowCore = true;

    arrowGroup.add(shaftOutline, headOutline, shaft, head);
    arrowGroup.name = 'front_direction_arrow';
    g.add(arrowGroup);

    return g;
  }

  /** Fast zero-allocation validity tint swap for active build ghost */
  setGhostValid(group: THREE.Group, valid: boolean): void {
    const bodyMat = valid ? this.ghostValidMat : this.ghostInvalidMat;
    const arrowMat = valid ? this.arrowValidMat : this.arrowInvalidMat;
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.userData.isGhostBody) mesh.material = bodyMat;
        else if (mesh.userData.isGhostArrowCore) mesh.material = arrowMat;
      }
    });
  }

  /** Cleanly dispose all transient (non-shared) GPU geometries & materials inside a removed furniture/ghost group */
  disposeGroup(group: THREE.Object3D): void {
    const disposedGeoms = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !this.sharedResources.has(mesh.geometry) && !disposedGeoms.has(mesh.geometry)) {
          disposedGeoms.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat && !this.sharedResources.has(mat) && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
        }
      }
    });
  }

  private buildChair(cushionMat?: THREE.Material): THREE.Group {
    const ch = new THREE.Group();
    const seatCushionMat = cushionMat ?? this.leatherMat;

    // 4 slender tapered walnut legs with brass foot ferrules
    for (const lx of [-0.155, 0.155]) {
      for (const lz of [-0.145, 0.145]) {
        const ferrule = new THREE.Mesh(this.cyl(0.017, 0.016, 0.045, 6), this.brassMat);
        ferrule.position.set(lx, 0.022, lz);
        const leg = new THREE.Mesh(this.cyl(0.022, 0.017, 0.315, 8), this.woodMat);
        leg.position.set(lx, 0.2, lz);
        leg.castShadow = true;
        ch.add(ferrule, leg);
      }
      // Side stretcher rail for classic bistro chair structure
      const stretcher = new THREE.Mesh(this.box(0.02, 0.022, 0.27), this.woodMat);
      stretcher.position.set(lx, 0.14, 0);
      ch.add(stretcher);
    }

    // Molded oak seat frame & plump upholstered seat cushion
    const frame = new THREE.Mesh(this.box(0.37, 0.044, 0.35), this.oakMat);
    frame.position.y = 0.356;
    frame.castShadow = true;
    const cushion = new THREE.Mesh(this.box(0.335, 0.048, 0.325), seatCushionMat);
    cushion.position.y = 0.394;
    ch.add(frame, cushion);

    // Framed slatted backrest strictly at z = -0.18 (preserves Phase 6A seated sprite clearance!)
    for (const sx of [-0.162, 0.162]) {
      const stile = new THREE.Mesh(this.cyl(0.018, 0.021, 0.37, 8), this.woodMat);
      stile.position.set(sx, 0.555, -0.18);
      stile.castShadow = true;
      ch.add(stile);
    }
    const crestRail = new THREE.Mesh(this.box(0.365, 0.052, 0.042), this.mahoganyMat);
    crestRail.position.set(0, 0.725, -0.18);
    crestRail.castShadow = true;
    const crestInlay = new THREE.Mesh(this.box(0.24, 0.014, 0.046), this.brassMat);
    crestInlay.position.set(0, 0.725, -0.18);
    const lowerRail = new THREE.Mesh(this.box(0.31, 0.026, 0.03), this.woodMat);
    lowerRail.position.set(0, 0.45, -0.18);
    ch.add(crestRail, crestInlay, lowerRail);

    for (const slx of [-0.088, 0, 0.088]) {
      const slat = new THREE.Mesh(this.box(0.024, 0.25, 0.018), this.woodMat);
      slat.position.set(slx, 0.585, -0.18);
      ch.add(slat);
    }
    return ch;
  }

  private buildBarStool(): THREE.Group {
    const stool = new THREE.Group();
    const base = new THREE.Mesh(this.cyl(0.13, 0.17, 0.03, 12), this.chromeMat);
    base.position.y = 0.015;
    const stem = new THREE.Mesh(this.cyl(0.026, 0.032, 0.45, 10), this.chromeMat);
    stem.position.y = 0.25;
    stem.castShadow = true;
    const footRing = new THREE.Mesh(this.torus(0.145, 0.011, 6, 12), this.chromeMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.195;
    const spokeA = new THREE.Mesh(this.box(0.27, 0.014, 0.014), this.chromeMat);
    spokeA.position.y = 0.195;
    const spokeB = new THREE.Mesh(this.box(0.014, 0.014, 0.27), this.chromeMat);
    spokeB.position.y = 0.195;
    const seatCollar = new THREE.Mesh(this.cyl(0.165, 0.15, 0.024, 12), this.brassMat);
    seatCollar.position.y = 0.474;
    const sTop = new THREE.Mesh(this.cyl(0.185, 0.18, 0.068, 12), this.leatherMat);
    sTop.position.y = 0.514;
    sTop.castShadow = true;
    const tuft = new THREE.Mesh(this.cyl(0.022, 0.022, 0.012, 8), this.brassMat);
    tuft.position.y = 0.552;
    stool.add(base, stem, footRing, spokeA, spokeB, seatCollar, sTop, tuft);
    return stool;
  }

  private addPlaceSetting(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    faceX: number,
    faceZ: number,
    luxury = false
  ): void {
    const setting = new THREE.Group();
    setting.position.set(x, y, z);
    setting.rotation.y = Math.atan2(faceX, faceZ);

    if (luxury) {
      const charger = new THREE.Mesh(this.cyl(0.118, 0.102, 0.008, 10), this.brassMat);
      charger.position.y = 0.004;
      setting.add(charger);
    }
    const plate = new THREE.Mesh(this.cyl(0.096, 0.08, 0.012, 10), this.porcelainMat);
    plate.position.y = luxury ? 0.012 : 0.006;
    const napkin = new THREE.Mesh(this.box(0.048, 0.01, 0.085), this.clothMats.ivory);
    napkin.position.set(-0.125, 0.005, 0);
    const fork = new THREE.Mesh(this.box(0.01, 0.006, 0.1), this.chromeMat);
    fork.position.set(-0.125, 0.012, 0);
    const knife = new THREE.Mesh(this.box(0.01, 0.006, 0.105), this.chromeMat);
    knife.position.set(0.118, 0.004, 0);
    // Tiny crystal goblet on right-forward corner
    const gFoot = new THREE.Mesh(this.cyl(0.018, 0.018, 0.006, 8), this.glassMat);
    gFoot.position.set(0.095, 0.004, 0.085);
    const gStem = new THREE.Mesh(this.cyl(0.005, 0.005, 0.032, 6), this.glassMat);
    gStem.position.set(0.095, 0.022, 0.085);
    const gBowl = new THREE.Mesh(this.cyl(0.022, 0.014, 0.042, 8), this.glassMat);
    gBowl.position.set(0.095, 0.056, 0.085);
    setting.add(plate, napkin, fork, knife, gFoot, gStem, gBowl);
    parent.add(setting);
  }

  private addTableLamp(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    shadeMat: THREE.Material
  ): void {
    const base = new THREE.Mesh(this.cyl(0.056, 0.074, 0.026, 10), this.brassMat);
    base.position.set(x, y + 0.013, z);
    const stem = new THREE.Mesh(this.cyl(0.013, 0.019, 0.155, 8), this.brassMat);
    stem.position.set(x, y + 0.1, z);
    const bulb = new THREE.Mesh(this.sph(0.034, 8, 6), this.lampBulbMat);
    bulb.position.set(x, y + 0.185, z);
    const shade = new THREE.Mesh(this.cyl(0.072, 0.145, 0.135, 12), shadeMat);
    shade.position.set(x, y + 0.215, z);
    const topRing = new THREE.Mesh(this.torus(0.073, 0.008, 6, 12), this.brassMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.set(x, y + 0.282, z);
    const botRing = new THREE.Mesh(this.torus(0.145, 0.009, 6, 12), this.brassMat);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.set(x, y + 0.148, z);
    const finial = new THREE.Mesh(this.sph(0.018, 6, 6), this.brassMat);
    finial.position.set(x, y + 0.298, z);
    parent.add(base, stem, bulb, shade, topRing, botRing, finial);
  }

  /** Sculpted 3D Japanese Nishikigoi koi (facing +Z) with dorsal markings, pectoral fins & fanned tail */
  private buildKoiFish(primaryCol: string, spotCol: string, scale = 1): THREE.Group {
    const koi = new THREE.Group();
    const bodyMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: primaryCol,
        emissive: primaryCol,
        emissiveIntensity: 0.16,
        roughness: 0.25,
        metalness: 0.08,
      })
    );
    const spotMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: spotCol,
        emissive: spotCol,
        emissiveIntensity: 0.18,
        roughness: 0.28,
      })
    );
    const finMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: '#FFF6EA',
        roughness: 0.35,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      })
    );

    // Tapered fusiform main body (head towards +Z, tail towards -Z)
    const body = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.048, 12, 10)), bodyMat);
    body.scale.set(0.76, 0.56, 2.35);
    koi.add(body);

    // Vibrant dorsal Kohaku/Sanke markings across back & head
    const crownSpot = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.032, 8, 8)), spotMat);
    crownSpot.scale.set(0.85, 0.42, 1.15);
    crownSpot.position.set(0, 0.017, 0.045);
    koi.add(crownSpot);
    const backSpot = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.034, 8, 8)), spotMat);
    backSpot.scale.set(0.82, 0.4, 1.25);
    backSpot.position.set(0.004, 0.017, -0.028);
    koi.add(backSpot);

    // Swept translucent pectoral fins
    for (const sx of [-1, 1]) {
      const pFin = new THREE.Mesh(this.reg(new THREE.CircleGeometry(0.042, 8, 0, Math.PI)), finMat);
      pFin.rotation.x = -Math.PI / 2;
      pFin.rotation.z = sx > 0 ? -0.55 : Math.PI + 0.55;
      pFin.position.set(sx * 0.034, -0.004, 0.022);
      koi.add(pFin);
    }

    // Graceful fanned caudal V-tail fin
    const tail = new THREE.Mesh(this.reg(new THREE.ConeGeometry(0.042, 0.095, 4)), finMat);
    tail.rotation.x = Math.PI / 2;
    tail.scale.set(1.15, 1, 0.25);
    tail.position.set(0, 0, -0.145);
    koi.add(tail);

    // Subtle dorsal ridge fin
    const dorsal = new THREE.Mesh(this.box(0.006, 0.028, 0.085), finMat);
    dorsal.position.set(0, 0.028, -0.015);
    koi.add(dorsal);

    koi.scale.setScalar(scale);
    return koi;
  }

  /** Sculpted 3D tropical reef fish (facing +Z) for the illuminated aquarium */
  private buildTropicalFish(bodyCol: string, accentCol: string): THREE.Group {
    const fish = new THREE.Group();
    const bMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: bodyCol,
        emissive: bodyCol,
        emissiveIntensity: 0.34,
        roughness: 0.28,
      })
    );
    const aMat = this.reg(
      new THREE.MeshStandardMaterial({
        color: accentCol,
        emissive: accentCol,
        emissiveIntensity: 0.28,
        roughness: 0.3,
      })
    );
    const body = new THREE.Mesh(this.reg(new THREE.SphereGeometry(0.042, 10, 8)), bMat);
    body.scale.set(0.45, 0.92, 1.55);
    fish.add(body);
    const stripe = new THREE.Mesh(this.box(0.042, 0.072, 0.022), aMat);
    stripe.position.set(0, 0, 0.01);
    fish.add(stripe);
    const tail = new THREE.Mesh(this.reg(new THREE.ConeGeometry(0.036, 0.06, 4)), aMat);
    tail.rotation.x = Math.PI / 2;
    tail.scale.set(0.28, 1, 1.1);
    tail.position.set(0, 0, -0.082);
    fish.add(tail);
    return fish;
  }

  /** Painted alpha-cutout botanical ficus/boxwood foliage spray with natural veins & shading */
  private createBotanicalLeafClusterTexture(): THREE.CanvasTexture {
    const s = 128;
    const canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, s, s);

    // Subtle dark woody twigs in center
    ctx.strokeStyle = '#3F2D22';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 114);
    ctx.quadraticCurveTo(62, 72, 64, 26);
    ctx.moveTo(63, 86);
    ctx.quadraticCurveTo(40, 68, 22, 52);
    ctx.moveTo(64, 78);
    ctx.quadraticCurveTo(86, 62, 106, 48);
    ctx.stroke();

    const leaves: Array<[number, number, number, number, number, string, string]> = [
      // Back shadow leaves
      [42, 86, 15, 9, -0.7, '#1E4C2B', '#2C693B'],
      [84, 86, 15, 9, 0.7, '#1E4C2B', '#2C693B'],
      [28, 66, 16, 10, -0.95, '#215430', '#317341'],
      [98, 66, 16, 10, 0.95, '#215430', '#317341'],
      [64, 92, 14, 9, 0.08, '#1B4426', '#2A6338'],
      [46, 52, 17, 10, -0.55, '#245B33', '#387F49'],
      [82, 52, 17, 10, 0.55, '#245B33', '#387F49'],
      // Mid lush emerald leaves
      [34, 76, 15, 9, -1.15, '#296739', '#418B4D'],
      [94, 76, 15, 9, 1.15, '#296739', '#418B4D'],
      [24, 48, 15, 9, -0.75, '#2E723E', '#4A9955'],
      [104, 48, 15, 9, 0.75, '#2E723E', '#4A9955'],
      [54, 70, 16, 10, -0.35, '#2D6F3D', '#4B9A56'],
      [74, 70, 16, 10, 0.35, '#2D6F3D', '#4B9A56'],
      [40, 36, 15, 9, -0.45, '#357D44', '#58AA60'],
      [88, 36, 15, 9, 0.45, '#357D44', '#58AA60'],
      [64, 58, 16, 10, -0.06, '#327742', '#52A25B'],
      // Sunlit fresh top shoots
      [52, 34, 15, 9, -0.22, '#3E8C4B', '#6ABB6A'],
      [76, 34, 15, 9, 0.22, '#3E8C4B', '#6ABB6A'],
      [64, 24, 15, 9, 0.04, '#479952', '#78C974'],
      [34, 56, 13, 8, -0.82, '#3B8648', '#62B364'],
      [94, 56, 13, 8, 0.82, '#3B8648', '#62B364'],
      [64, 42, 14, 9, 0.12, '#41914D', '#6EC06D'],
    ];

    for (const [lx, ly, rx, ry, ang, cDark, cLight] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(0, -ry, 0, ry);
      grad.addColorStop(0, cLight);
      grad.addColorStop(0.55, cDark);
      grad.addColorStop(1, '#183C22');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -rx);
      ctx.bezierCurveTo(ry * 1.15, -rx * 0.45, ry * 1.05, rx * 0.5, 0, rx);
      ctx.bezierCurveTo(-ry * 1.05, rx * 0.5, -ry * 1.15, -rx * 0.45, 0, -rx);
      ctx.closePath();
      ctx.fill();
      // Delicate center leaf vein
      ctx.strokeStyle = 'rgba(182, 232, 158, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, rx * 0.72);
      ctx.lineTo(0, -rx * 0.72);
      ctx.stroke();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.reg(tex);
  }

  /** Painted alpha-cutout Kyoto sakura blossom spray with fine dark twigs, 5-petal flowers & golden stamens */
  private createSakuraClusterTexture(): THREE.CanvasTexture {
    const s = 128;
    const canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, s, s);

    // Fine dark cherry twigs radiating softly
    ctx.strokeStyle = '#3B2220';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 114);
    ctx.quadraticCurveTo(60, 74, 52, 26);
    ctx.moveTo(62, 84);
    ctx.quadraticCurveTo(36, 70, 18, 52);
    ctx.moveTo(60, 74);
    ctx.quadraticCurveTo(88, 58, 108, 42);
    ctx.moveTo(56, 52);
    ctx.quadraticCurveTo(78, 36, 92, 22);
    ctx.stroke();

    const drawBlossom = (bx: number, by: number, rad: number, rot: number, tint: string, innerTint: string) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5);
        const grad = ctx.createRadialGradient(0, -rad * 0.2, 1, 0, -rad * 0.65, rad);
        grad.addColorStop(0, innerTint);
        grad.addColorStop(0.65, tint);
        grad.addColorStop(1, '#FFF8FB');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-rad * 0.56, -rad * 0.28, -rad * 0.52, -rad * 0.96, -rad * 0.14, -rad * 1.02);
        ctx.lineTo(0, -rad * 0.84); // classic sakura petal notch!
        ctx.lineTo(rad * 0.14, -rad * 1.02);
        ctx.bezierCurveTo(rad * 0.52, -rad * 0.96, rad * 0.56, -rad * 0.28, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Deep rose core + golden stamen dots
      ctx.fillStyle = '#D96488';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7D272';
      for (let j = 0; j < 5; j++) {
        const a = (j * Math.PI * 2) / 5 + 0.3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad * 0.28, Math.sin(a) * rad * 0.28, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const flowers: Array<[number, number, number, number, string, string]> = [
      [30, 74, 15, 0.2, '#F4AFC6', '#E57A9E'],
      [96, 70, 15, 0.9, '#F4AFC6', '#E57A9E'],
      [46, 86, 14, 1.4, '#F7BED1', '#EA89AA'],
      [82, 84, 14, 0.5, '#F4AFC6', '#E57A9E'],
      [24, 50, 14, 0.7, '#FAD0DF', '#F09BB7'],
      [104, 48, 14, 1.2, '#FAD0DF', '#F09BB7'],
      [64, 72, 16, 0.4, '#F9C4D6', '#EC8EAE'],
      [42, 60, 16, 1.1, '#FCD7E4', '#F19DB9'],
      [84, 58, 16, 0.3, '#FCD7E4', '#F19DB9'],
      [58, 50, 17, 0.8, '#FFE3ED', '#F5ABC3'],
      [76, 42, 15, 1.5, '#FFE0EB', '#F3A4BE'],
      [38, 36, 14, 0.25, '#FFDCE8', '#F29EB9'],
      [90, 32, 13, 0.95, '#FFE6EF', '#F6B0C7'],
      [56, 26, 15, 0.6, '#FFE8F0', '#F6B4CA'],
      [72, 24, 14, 1.3, '#FFE8F0', '#F6B4CA'],
      [64, 38, 16, 0.15, '#FFECF2', '#F7B8CD'],
    ];

    for (const [bx, by, r, rot, tint, innerTint] of flowers) {
      drawBlossom(bx, by, r, rot, tint, innerTint);
    }

    // Tiny pink buds around outer fringe
    ctx.fillStyle = '#EB87A8';
    for (const [ux, uy] of [
      [16, 60],
      [112, 58],
      [28, 30],
      [102, 28],
      [64, 14],
    ]) {
      ctx.beginPath();
      ctx.ellipse(ux, uy, 4.5, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.reg(tex);
  }

  /** Crisp illuminated touchscreen POS checkout display texture */
  private createPosScreenTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#151C26';
    ctx.fillRect(0, 0, 128, 96);
    // Warm amber header bar
    ctx.fillStyle = '#C98A3E';
    ctx.fillRect(4, 4, 120, 14);
    ctx.fillStyle = '#1B140C';
    ctx.fillRect(10, 9, 44, 4);
    // Itemized check list on left
    ctx.fillStyle = '#212D3C';
    ctx.fillRect(6, 22, 68, 52);
    ctx.fillStyle = '#9BC8E8';
    ctx.fillRect(10, 28, 42, 4);
    ctx.fillRect(10, 38, 36, 4);
    ctx.fillRect(10, 48, 46, 4);
    ctx.fillStyle = '#F7D272';
    ctx.fillRect(10, 62, 56, 6);
    // Keypad grid on right
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#2E3D52';
        ctx.fillRect(80 + c * 14, 22 + r * 14, 11, 11);
      }
    }
    // Green checkout button at bottom
    ctx.fillStyle = '#38C872';
    ctx.fillRect(80, 66, 40, 22);
    ctx.fillStyle = '#E8FFF0';
    ctx.fillRect(88, 75, 24, 4);
    // Status bar bottom left
    ctx.fillStyle = '#31455C';
    ctx.fillRect(6, 78, 68, 10);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return this.reg(tex);
  }

  private box(w: number, h: number, d: number): THREE.BoxGeometry {
    const key = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`;
    let geo = this.boxCache.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(w, h, d);
      this.boxCache.set(key, geo);
      this.sharedResources.add(geo);
      this.disposables.push(geo);
    }
    return geo;
  }

  private cyl(rt: number, rb: number, h: number, segs = 12): THREE.CylinderGeometry {
    const key = `${rt.toFixed(3)},${rb.toFixed(3)},${h.toFixed(3)},${segs}`;
    let geo = this.cylCache.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rt, rb, h, segs);
      this.cylCache.set(key, geo);
      this.sharedResources.add(geo);
      this.disposables.push(geo);
    }
    return geo;
  }

  private sph(r: number, ws = 8, hs = 6): THREE.SphereGeometry {
    const key = `${r.toFixed(3)},${ws},${hs}`;
    let geo = this.sphCache.get(key);
    if (!geo) {
      geo = new THREE.SphereGeometry(r, ws, hs);
      this.sphCache.set(key, geo);
      this.sharedResources.add(geo);
      this.disposables.push(geo);
    }
    return geo;
  }

  private torus(r: number, tube: number, rs = 6, ts = 12): THREE.TorusGeometry {
    const key = `${r.toFixed(3)},${tube.toFixed(3)},${rs},${ts}`;
    let geo = this.torusCache.get(key);
    if (!geo) {
      geo = new THREE.TorusGeometry(r, tube, rs, ts);
      this.torusCache.set(key, geo);
      this.sharedResources.add(geo);
      this.disposables.push(geo);
    }
    return geo;
  }

  private plane(w: number, h: number): THREE.PlaneGeometry {
    const key = `${w.toFixed(3)},${h.toFixed(3)}`;
    let geo = this.planeCache.get(key);
    if (!geo) {
      geo = new THREE.PlaneGeometry(w, h);
      this.planeCache.set(key, geo);
      this.sharedResources.add(geo);
      this.disposables.push(geo);
    }
    return geo;
  }

  private mat<T extends THREE.Material>(key: string, factory: () => T): T {
    let m = this.matCache.get(key) as T | undefined;
    if (!m) {
      m = factory();
      this.matCache.set(key, m);
      this.sharedResources.add(m);
      this.disposables.push(m);
    }
    return m;
  }

  private reg<T extends { dispose: () => void }>(d: T): T {
    if (this.isConstructing) {
      this.sharedResources.add(d as unknown as object);
      this.disposables.push(d);
    }
    return d;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.disposables.length = 0;
    this.sharedResources.clear();
    this.boxCache.clear();
    this.cylCache.clear();
    this.sphCache.clear();
    this.torusCache.clear();
    this.planeCache.clear();
    this.matCache.clear();
  }
}
