/** 在預覽裡播建模過程：角色、動作、秒數一改就重做 */
import { createFilm, type Film, makingSeconds } from './making';
import { type AvatarDoc, tool } from './model';
import { lease } from './session';
import type { Studio } from './studio';

export function createFilming(studio: Studio, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  let film: Film | null = null;
  let making = false;
  let began = 0;
  let made: readonly unknown[] = [];
  let turn = 0;
  const under = () => canvas.previousElementSibling as HTMLElement | null;
  const drop = () => {
    film?.dispose();
    film = null;
    canvas.style.display = 'none';
    /* 底下那張拿來畫拼圖的材料，播的時候不能露出來 */
    under()?.style.removeProperty('opacity');
    studio.rest();
    made = [];
    turn++;
  };
  const keys = (d: AvatarDoc) => [
    studio.worn,
    d.now,
    d.x,
    d.pose,
    d.scene,
    d.track,
    d.making.build,
    d.making.dance,
    d.making.motion,
    d.making.words,
  ];
  const make = async (d: AvatarDoc) => {
    const mine = ++turn;
    making = true;
    try {
      const next = await createFilm(studio, d, d.making);
      if (mine !== turn) {
        next.dispose();
        return;
      }
      film = next;
      began = 0;
    } catch {
      /* 做不出來就照平常的樣子 */
    } finally {
      making = false;
    }
  };
  return {
    /** 每一格叫一次；在播的時候回傳 true（平常的預覽先不要畫） */
    step(now: number, on: boolean, size: { w: number; h: number }): boolean {
      if (!on || !studio.ready || !ctx || lease.busy) {
        if (film) drop();
        return false;
      }
      const d = tool.now();
      const next = keys(d);
      if (!making && (made.length !== next.length || next.some((v, i) => v !== made[i]))) {
        drop();
        made = next;
        void make(d);
      }
      if (!film) return false;
      if (!began) began = now;
      const el = under();
      if (canvas.width !== size.w || canvas.height !== size.h) {
        canvas.width = size.w;
        canvas.height = size.h;
      }
      if (el) {
        el.style.opacity = '0';
        Object.assign(canvas.style, {
          display: 'block',
          left: `${el.offsetLeft}px`,
          top: `${el.offsetTop}px`,
          width: `${el.offsetWidth}px`,
          height: `${el.offsetHeight}px`,
        });
      }
      const { backdrop, back } = d.scene;
      film.draw(
        ctx,
        size.w,
        size.h,
        ((now - began) / 1000) % makingSeconds(d.making),
        backdrop ? back : null,
        studio.stage.getCamera(),
      );
      return true;
    },
    stop: drop,
  };
}
