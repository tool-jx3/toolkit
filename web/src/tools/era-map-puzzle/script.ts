/**
 * GM 台本（規格 3.10）：純文字（換行 \n），「下載 TXT」「複製」與 GM 整組 ZIP 用同一段。
 * 段落（本站自己的編排）：抬頭與基本資料 → GM 備忘 → 一覽（六組地點＋路線） → 開場 → 每一步（誰說什麼、誰念什麼）
 * → 卡住時（4 段提示） → 結束後。
 */
import { type Doc, PLACE_INDEXES, SIDES, type Side, sideLetter } from './model';
import { buildCards, clueText, fileCodeOf, hintLines, routeSteps } from './puzzle';
import { S } from './strings';

const roomOf = (d: Doc, side: Side, place: number): string => d.rooms[side][place] || S.sheet.empty;

/** 某一邊說出某一間的線索 */
const sayLine = (d: Doc, side: Side, place: number): string =>
  S.script.say(
    sideLetter(side),
    roomOf(d, side, place),
    S.clue.word[d.clue],
    clueText(d, side, place) || S.sheet.empty,
  );

/** 一覽的線索欄：痕跡兩邊不同，其他兩種兩邊一樣 */
const clueCell = (d: Doc, place: number): string => {
  const a = clueText(d, 0, place) || S.sheet.empty;
  return d.clue === 'trace' ? S.script.clueBoth(a, clueText(d, 1, place) || S.sheet.empty) : a;
};

export function scriptText(d: Doc, code = fileCodeOf(d)): string {
  const steps = routeSteps(d);
  const cards = buildCards(d);
  const onRoute = new Map(steps.map((st) => [st.place, st]));
  const out: string[] = [
    S.script.head,
    S.script.file(code),
    S.script.facts.title(d.title || S.sheet.empty),
    S.script.facts.eras(d.eras[0] || S.sheet.empty, d.eras[1] || S.sheet.empty),
    S.script.facts.answer(d.answer || S.sheet.empty, steps.length),
    S.script.facts.clue(S.clue.names[d.clue]),
    S.script.facts.starter(sideLetter(d.first)),
    S.script.facts.hand(code),
    '',
    S.script.notesTitle,
    d.story.notes.trim() || S.script.none,
    '',
    S.script.tableTitle,
  ];
  for (const i of PLACE_INDEXES) {
    const st = onRoute.get(i);
    out.push(
      S.script.tableRow(
        i + 1,
        roomOf(d, 0, i),
        roomOf(d, 1, i),
        clueCell(d, i),
        st ? S.script.tableRoute(st.k + 1, sideLetter(st.side), st.digit) : S.script.tableOff,
      ),
    );
  }
  out.push('', S.script.openTitle, d.story.intro.trim() || S.script.noIntro);

  out.push('', S.script.stepsTitle, `${S.script.stepStart}　${sayLine(d, d.first, d.order[0])}`);
  for (const st of steps) {
    const L = sideLetter(st.side);
    out.push(
      `${S.script.stepLabel(st.k + 1)}　${S.script.find(L, roomOf(d, st.side, st.place), st.digit)}`,
    );
    if (!steps[st.k + 1]) {
      out.push(S.script.done);
      continue;
    }
    const next = cards[st.side][st.place].next;
    out.push(S.script.thenNext(roomOf(d, st.side, next), sayLine(d, st.side, next)));
  }

  out.push('', S.script.stuckTitle);
  hintLines(d).forEach((h, i) => {
    out.push(`(${i + 1}) ${h}`);
  });
  out.push(S.script.stuckExtra);

  out.push('', S.script.endTitle);
  if (d.story.separateEndings) {
    for (const s of SIDES)
      out.push(`${sideLetter(s)}　${d.story.endings[s].trim() || S.script.noEnding}`);
  } else out.push(d.story.ending.trim() || S.script.noEnding);
  out.push('');
  return out.join('\n');
}
