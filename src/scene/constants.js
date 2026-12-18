import * as THREE from 'three';

export const FOV = 36;
export const PITCH = 0.32; // every planet is tipped slightly towards the camera so rings/poles read in 3D
export const SUN_DIR = new THREE.Vector3(-1, 0.45, 0.8).normalize(); // direction towards the Sun
export const MW_NORMAL = new THREE.Vector3(0.35, 0.85, -0.4).normalize(); // plane of the faint Milky Way band
