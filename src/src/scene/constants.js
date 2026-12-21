import * as THREE from 'three';

export const FOV = 36;
export const PITCH = 0.32; // every planet is tipped slightly towards the camera so rings/poles read in 3D
export const SUN_DIR = new THREE.Vector3(-1, 0.45, 0.8).normalize(); // direction towards the Sun
export const MW_NORMAL = new THREE.Vector3(0.35, 0.85, -0.4).normalize(); // plane of the faint Milky Way band

export const OVERVIEW_ZOOM_OUT = 1.2; // >1 pulls the overview camera back so the whole system breathes
export const SHEET_BREAKPOINT = 760; // px: below this the info panel becomes a bottom sheet

/** Shared, mutable focus state read every frame by the camera and the planets (no React re-renders). */
/** t: overview->focus (0..1), s: focus->surface tween (0..1), u: globe->flat-map unwrap (0..1, derived from s) */
export const focusStore = { id: null, t: 0, s: 0, u: 0 };
