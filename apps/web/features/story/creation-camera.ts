import * as T from 'three';

const MIN_PITCH = -0.16;
const MAX_PITCH = 0.62;

/** A small third-person orbit/follow controller for the Creation renderer. */
export class CreationCamera {
  private readonly position = new T.Vector3();
  private readonly focus = new T.Vector3();
  private readonly smoothedFocus = new T.Vector3();
  private readonly probeOrigin = new T.Vector3();
  private readonly rayDirection = new T.Vector3();
  private readonly probePosition = new T.Vector3();
  private readonly raycaster = new T.Raycaster();
  private readonly hits: T.Intersection[] = [];
  private yaw = 0;
  private pitch = 0.1;
  private smoothedYaw = 0;
  private smoothedPitch = 0.1;
  private probeElapsed = 1;
  private clippedDistance: number | undefined;

  constructor(
    private readonly camera: T.PerspectiveCamera,
    private readonly occluders: T.Object3D[],
    private readonly distance: number,
    initialFocus: T.Vector3,
  ) {
    this.focus.copy(initialFocus);
    this.smoothedFocus.copy(initialFocus);
    this.raycaster.near = 0;
    this.raycaster.far = distance + 3;
  }

  orbit(deltaX: number, deltaY: number) {
    this.yaw = T.MathUtils.euclideanModulo(this.yaw - deltaX * 0.006 + Math.PI, Math.PI * 2) - Math.PI;
    this.pitch = T.MathUtils.clamp(this.pitch + deltaY * 0.004, MIN_PITCH, MAX_PITCH);
  }

  recenter() {
    this.yaw = 0;
    this.pitch = 0.1;
  }

  follow(actor: T.Vector3, dt: number) {
    const followAlpha = 1 - Math.exp(-dt * 5);
    const yawDelta = Math.atan2(
      Math.sin(this.yaw - this.smoothedYaw),
      Math.cos(this.yaw - this.smoothedYaw),
    );
    this.smoothedYaw += yawDelta * followAlpha;
    this.smoothedPitch += (this.pitch - this.smoothedPitch) * followAlpha;
    const behindX = Math.sin(this.smoothedYaw);
    const behindZ = Math.cos(this.smoothedYaw);
    const horizontalDistance = Math.cos(this.smoothedPitch) * this.distance;
    const cameraHeight = T.MathUtils.clamp(
      2.25 + Math.sin(this.smoothedPitch) * this.distance,
      1.85,
      6.4,
    );
    this.position.set(
      actor.x + behindX * horizontalDistance,
      cameraHeight,
      actor.z + behindZ * horizontalDistance,
    );
    this.focus.set(
      actor.x - behindX * 2.25,
      1.3,
      actor.z - behindZ * 2.25,
    );
    this.probeOrigin.set(
      actor.x + behindX * 0.82,
      1.35,
      actor.z + behindZ * 0.82,
    );

    const desiredDistance = this.probeOrigin.distanceTo(this.position);
    this.rayDirection.subVectors(this.position, this.probeOrigin).normalize();
    this.probeElapsed += dt;
    const moved = this.probePosition.distanceToSquared(this.position) > 0.16;
    if (this.occluders.length && (this.probeElapsed >= 0.1 || moved)) {
      this.probeElapsed = 0;
      this.probePosition.copy(this.position);
      this.raycaster.far = desiredDistance;
      this.raycaster.set(this.probeOrigin, this.rayDirection);
      this.hits.length = 0;
      this.raycaster.intersectObjects(this.occluders, false, this.hits);
      const blockingHit = this.hits.find(
        (hit) => hit.distance > 0.9 && hit.distance < desiredDistance - 0.35,
      );
      this.clippedDistance = blockingHit
        ? Math.max(0.9, blockingHit.distance - 0.35)
        : undefined;
      this.hits.length = 0;
    }

    let collided = false;
    if (this.clippedDistance !== undefined) {
      this.position.copy(this.probeOrigin).addScaledVector(this.rayDirection, this.clippedDistance);
      collided = true;
    }
    this.focus.y = T.MathUtils.clamp(this.focus.y, 1.05, 1.65);
    if (collided) this.camera.position.copy(this.position);
    else this.camera.position.lerp(this.position, followAlpha);
    this.smoothedFocus.lerp(this.focus, 1 - Math.exp(-dt * 6));
    this.camera.lookAt(this.smoothedFocus);
  }

  present(position: T.Vector3, focus: T.Vector3, dt: number) {
    this.focus.copy(focus);
    this.smoothedFocus.lerp(focus, 1 - Math.exp(-dt * 2.5));
    this.camera.position.lerp(position, 1 - Math.exp(-dt * 4));
    this.camera.lookAt(this.smoothedFocus);
  }

  /** Restore the actual exploration pose without changing the player's orbit. */
  capturePresentationReturn() {
    const position = this.camera.position.clone();
    const focus = this.smoothedFocus.clone();
    const exitPosition = new T.Vector3();
    const exitFocus = new T.Vector3();
    let returning = false;
    return (progress: number) => {
      if (!returning) {
        exitPosition.copy(this.camera.position);
        exitFocus.copy(this.smoothedFocus);
        returning = true;
      }
      const blend = T.MathUtils.smoothstep(progress, 0, 1);
      this.camera.position.lerpVectors(exitPosition, position, blend);
      this.smoothedFocus.lerpVectors(exitFocus, focus, blend);
      this.camera.lookAt(this.smoothedFocus);
    };
  }
}
