import type { ViewerCamera, ViewerControlsOptions } from '@shared/types.ts';

export const attach_viewer_controls = (
  canvas: HTMLCanvasElement,
  camera: ViewerCamera,
  options: ViewerControlsOptions,
): () => void => {
  const {
    min_zoom,
    max_zoom,
    on_camera_change,
    reset_zoom,
    on_reset_requested,
  } = options;

  const on_wheel = (event: WheelEvent) => {
    event.preventDefault();

    const factor = Math.exp(-event.deltaY * 0.0015);
    const next_zoom = Math.min(
      max_zoom,
      Math.max(min_zoom, camera.zoom * factor),
    );
    const scale = next_zoom / camera.zoom;
    if (scale === 1) return;

    camera.x = event.clientX - (event.clientX - camera.x) * scale;
    camera.y = event.clientY - (event.clientY - camera.y) * scale;
    camera.zoom = next_zoom;

    on_camera_change();
  };

  let panning = false;
  let last_x = 0;
  let last_y = 0;

  const on_pointer_down = (event: PointerEvent) => {
    if (event.button !== 0 && event.button !== 1) return;
    event.preventDefault();
    panning = true;
    last_x = event.clientX;
    last_y = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  };

  const on_pointer_move = (event: PointerEvent) => {
    if (!panning) return;
    camera.x += event.clientX - last_x;
    camera.y += event.clientY - last_y;
    last_x = event.clientX;
    last_y = event.clientY;
    on_camera_change();
  };

  const stop_panning = (event: PointerEvent) => {
    if (!panning) return;
    if (
      event.type === 'pointerup' && event.button !== 0 && event.button !== 1
    ) return;
    panning = false;
    canvas.releasePointerCapture(event.pointerId);
  };

  const on_mouse_down = (event: MouseEvent) => {
    if (event.button === 1) event.preventDefault();
  };

  const on_key_down = (event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    if (event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.toLowerCase() !== 'r') return;

    const target = event.target;
    if (target instanceof HTMLElement) {
      const tag = target.tagName;
      if (
        target.isContentEditable ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT'
      ) {
        return;
      }
    }

    event.preventDefault();
    on_reset_requested();
    camera.x = 0;
    camera.y = 0;
    camera.zoom = reset_zoom;
    on_camera_change();
  };

  canvas.addEventListener('wheel', on_wheel, { passive: false });
  canvas.addEventListener('pointerdown', on_pointer_down);
  canvas.addEventListener('pointermove', on_pointer_move);
  canvas.addEventListener('pointerup', stop_panning);
  canvas.addEventListener('pointercancel', stop_panning);
  canvas.addEventListener('mousedown', on_mouse_down);
  self.addEventListener('keydown', on_key_down);

  return () => {
    canvas.removeEventListener('wheel', on_wheel);
    canvas.removeEventListener('pointerdown', on_pointer_down);
    canvas.removeEventListener('pointermove', on_pointer_move);
    canvas.removeEventListener('pointerup', stop_panning);
    canvas.removeEventListener('pointercancel', stop_panning);
    canvas.removeEventListener('mousedown', on_mouse_down);
    self.removeEventListener('keydown', on_key_down);
  };
};
