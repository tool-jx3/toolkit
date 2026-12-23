/**
 * 貼到 Roll20「Mod（API）指令碼」頁的指令碼：收到 !coc-import 就建立（或更新）角色、把屬性寫進去。
 * 本站自己寫的，只用 Roll20 公開的 Mod API（on、findObjs、createObj、setWithWorker、onSheetWorkerCompleted）。
 * 在 Roll20 的沙箱裡跑，沒有 atob、TextDecoder，所以自己解碼。
 */
import { COMMAND } from './plan';

export const MOD_SCRIPT = `// TRPG Toolkit：Roll20 角色卡匯入  https://tool-jx3.github.io/toolkit/tools/roll20-import/
// 收到聊天欄的 ${COMMAND} 就建立或更新角色。只有 GM 能用。
on('ready', () => {
  const COMMAND = '${COMMAND}';
  const ROW = /^repeating_.+_-TRPGTOOLKIT\\d{8}_/i;
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  const tell = (text) =>
    sendChat('角色卡匯入', '/w gm ' + text, null, { noarchive: true });
  const safe = (text) =>
    String(text).replace(/[&<>"'\\[\\]{}@%?|]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const decode = (text) => {
    let bits = 0;
    let count = 0;
    let out = '';
    for (const ch of text) {
      bits = (bits << 6) | ABC.indexOf(ch);
      count += 6;
      if (count >= 8) {
        count -= 8;
        out += '%' + ('0' + ((bits >> count) & 255).toString(16)).slice(-2);
        bits &= (1 << count) - 1;
      }
    }
    return JSON.parse(decodeURIComponent(out));
  };

  const write = (id, pairs) => {
    const have = {};
    findObjs({ _type: 'attribute', _characterid: id }).forEach((attr) => {
      have[attr.get('name').toLowerCase()] = attr;
    });
    pairs.forEach((pair) => {
      const max = /^(.+)_max$/.exec(pair[0]);
      const name = max ? max[1] : pair[0];
      const key = name.toLowerCase();
      if (!have[key]) have[key] = createObj('attribute', { characterid: id, name: name });
      have[key].setWithWorker(max ? { max: pair[1] } : { current: pair[1] });
    });
  };

  // 一個做完再做下一個：角色卡的自動計算才不會互相搶
  const queue = [];
  let busy = false;
  const next = () => {
    const job = queue.shift();
    busy = !!job;
    if (!job) return;
    try {
      load(job.data, job.selected);
    } catch (e) {
      tell('匯入失敗：' + safe(e && e.message ? e.message : e));
      next();
    }
  };
  const stop = (text) => {
    tell(text);
    next();
  };

  const load = (data, selected) => {
    let character;
    let isNew = false;
    if (data.t === 'token') {
      const token = selected && selected[0] && getObj('graphic', selected[0]._id);
      character = token && getObj('character', token.get('represents'));
      if (!character) return stop('請先選取一個有連結角色的棋子，再貼一次。');
    } else {
      if (!data.n) return stop('這個角色沒有名字，沒有匯入。');
      character = findObjs({ _type: 'character', name: data.n })[0];
      if (!character) {
        character = createObj('character', { name: data.n });
        isNew = true;
      }
    }
    const id = character.id;
    // 上次由這個指令碼加的列先拿掉，重貼時才不會重複
    findObjs({ _type: 'attribute', _characterid: id }).forEach((attr) => {
      if (ROW.test(attr.get('name'))) attr.remove();
    });
    if (data.g) character.set('gmnotes', safe(data.g).replace(/\\n/g, '<br>'));

    // 移動力、體格這些角色卡會自己算，等它算完再寫
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      write(id, data.l);
      tell((isNew ? '已建立：' : '已更新：') + safe(character.get('name')));
      next();
    };
    onSheetWorkerCompleted(finish);
    write(id, data.a);
    setTimeout(finish, 3000);
  };

  on('chat:message', (msg) => {
    if (msg.type !== 'api' || msg.content.split(/\\s/)[0] !== COMMAND) return;
    if (!playerIsGM(msg.playerid)) return;
    // 一次貼好幾行時，Roll20 可能合成一則：逐段讀
    const parts = msg.content.replace(/<br\\s*\\/?>/g, ' ').split(/\\s+/);
    parts.forEach((part) => {
      if (!part || part === COMMAND) return;
      let data;
      try {
        data = decode(part);
      } catch (e) {
        return tell('讀不出來，可能沒有整段複製到。請回網站再複製一次。');
      }
      if (!data || data.v !== 1) return tell('指令碼的版本不同，請回網站重新複製指令碼。');
      queue.push({ data: data, selected: msg.selected });
    });
    if (!busy) next();
  });

  log('TRPG Toolkit 角色卡匯入：已啟用');
});
`;
