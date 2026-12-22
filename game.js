const GAME_W = 1280;
const GAME_H = 720;
const NPC_SPOTS = [
  { name: "小海豚", x: 265, y: 505, color: [56, 187, 200], role: "泳伴" },
  { name: "阿波教練", x: 640, y: 465, color: [243, 163, 78], role: "救生員" },
  { name: "泡泡老師", x: 1015, y: 505, color: [203, 131, 224], role: "游泳老師" }
];
const BOSS_SPOT = { x: 1130, y: 510 };

let scene = "intro";
let questions = [];
let poolQuestions = [];
let finalQuestions = [];
let poolAnswered = { "小海豚": 0, "阿波教練": 0, "泡泡老師": 0 };
let finalAnswered = 0;
let currentQuestion = null;
let activeNpc = null;
let feedback = null;
let player = { x: 780, y: 550, facing: 1 };
let score = 0;
let correctCount = 0;
let endingStartedAt = 0;
let hintText = "";
let hintUntil = 0;
let audioCorrect;
let heroWalk;
let heroStop;
let owl;
let characterArt = {};
let sceneBackgrounds = [];
const touchKeys = new Set();
const answerLetters = ["A", "B", "C", "D"];

function preload() {
  const table = loadTable("data/questions.csv", "csv", "header");
  heroWalk = loadImage("assets/範例素材/images/hero_walk.png");
  heroStop = loadImage("assets/範例素材/images/hero_stop.png");
  owl = loadImage("assets/範例素材/images/guard.png");
  characterArt = {
    player: loadImage("assets/characters/player.svg"),
    dolphin: loadImage("assets/characters/dolphin.svg"),
    lifeguard: loadImage("assets/characters/lifeguard.svg"),
    teacher: loadImage("assets/characters/teacher.svg"),
    owl: loadImage("assets/characters/owl.svg"),
    boss: loadImage("assets/characters/breath-king.svg")
  };
  sceneBackgrounds = [
    loadImage("assets/範例素材/images/bg_1.png"),
    loadImage("assets/範例素材/images/bg_2.png"),
    loadImage("assets/範例素材/images/bg_3.png")
  ];
  window.swimQuestionTable = table;
}

function setup() {
  const canvas = createCanvas(GAME_W, GAME_H);
  canvas.parent("game-container");
  textFont("sans-serif");
  imageMode(CORNER);
  audioCorrect = new Audio("assets/範例素材/sounds/correct.wav");
  audioCorrect.volume = 0.55;
  questions = readQuestionTable(window.swimQuestionTable);
  poolQuestions = shuffle(questions.filter((question) => question.stage === "pool"));
  finalQuestions = shuffle(questions.filter((question) => question.stage === "final"));
  window.addEventListener("request-swim-hint", showHint);
  window.addEventListener("swim-key-down", (event) => touchKeys.add(event.detail));
  window.addEventListener("swim-key-up", (event) => touchKeys.delete(event.detail));
}

function readQuestionTable(table) {
  const rows = [];
  for (let row = 0; row < table.getRowCount(); row += 1) {
    rows.push({
      id: table.getString(row, "id"),
      stage: table.getString(row, "stage"),
      asker: table.getString(row, "asker"),
      question: table.getString(row, "question"),
      options: ["a", "b", "c", "d"].map((letter) => table.getString(row, `option_${letter}`)),
      answer: table.getString(row, "answer").trim().toUpperCase(),
      hint: table.getString(row, "hint"),
      explanation: table.getString(row, "explanation")
    });
  }
  return rows;
}

function draw() {
  updatePlayer();
  if (feedback) updateFeedback();
  drawBackdrop();
  if (scene === "intro") {
    drawIntro();
    return;
  }
  if (scene === "pool") {
    drawPoolScene();
    return;
  }
  if (scene === "final") {
    drawFinalScene();
    return;
  }
  drawEnding();
}

function drawBackdrop() {
  const backgroundIndex = scene === "final" ? 1 : scene === "ending" ? 2 : 0;
  const backdrop = sceneBackgrounds[backgroundIndex];
  if (backdrop) {
    image(backdrop, 0, 0, GAME_W, GAME_H);
  } else {
    background(20, 112, 137);
  }
  if (scene !== "ending") drawPoolWater();
}

function drawPoolWater() {
  noStroke();
  fill(8, 118, 157, 223);
  rect(0, 335, GAME_W, 276);
  fill(89, 222, 216, 215);
  rect(0, 333, GAME_W, 8);
  stroke(160, 247, 237, 105);
  strokeWeight(3);
  for (let lane = 0; lane < 5; lane += 1) {
    const y = 375 + lane * 49;
    for (let x = (frameCount * 1.4 + lane * 78) % 120; x < GAME_W; x += 120) {
      noFill();
      arc(x, y, 34, 11, PI, TWO_PI);
    }
  }
  noStroke();
  fill(248, 219, 164);
  rect(0, 611, GAME_W, 109);
  fill(255, 242, 207, 120);
  rect(0, 611, GAME_W, 9);
}

function drawIntro() {
  drawShade();
  drawPanel(120, 74, 1040, 568);
  drawPill("藍海學院・水域安全任務", 166, 120, "#96e4d0");
  fill(245);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  setTextSize(52);
  text("泳池大冒險", 164, 161);
  textStyle(NORMAL);
  fill(167, 224, 232);
  setTextSize(23);
  text("安全小泳將，集合！", 168, 224);

  drawDialogueBox(166, 260, 936, 80,
    "小安和泳伴挑戰十道游泳與水域安全題，成為安全小泳將！");
  drawCharacter(220, 505, [61, 147, 227], "小安", "玩家", false, 1.2);
  drawCharacter(425, 505, [66, 174, 202], "小海豚", "泳伴", false, 1.2);
  drawCharacter(640, 505, [244, 163, 79], "阿波教練", "救生員", false, 1.2);
  drawCharacter(855, 505, [193, 128, 218], "泡泡老師", "游泳老師", false, 1.2);
  drawOwl(1060, 505, 1.2);
  drawButton("開始下水", 508, 560, 264, 56, "#18a89b");
  fill(209, 235, 239);
  textAlign(CENTER, CENTER);
  setTextSize(14);
  text("劇情：小安在大人與救生員陪同下，挑戰成為安全小泳將。", 640, 631);
}

function drawPoolScene() {
  drawHud("第一關・泳池探索", `得分 ${score}`, `${Object.values(poolAnswered).reduce((sum, value) => sum + value, 0)} / 6`);
  NPC_SPOTS.forEach((npc, index) => {
    const completed = poolAnswered[npc.name] >= 2;
    drawCharacter(npc.x, npc.y, npc.color, npc.name, npc.role, completed);
    const distance = dist(player.x, player.y, npc.x, npc.y);
    if (!completed && distance < 145 && !currentQuestion && !feedback) {
      drawSpeechBubble(npc.x, npc.y - 113, "來聊聊！");
    }
  });
  drawPlayer();
  if (!currentQuestion && !feedback) {
    drawDialogueBox(24, 92, 520, 112,
      "靠近泳伴完成六題；需要提示時，按「請小智提示」。");
  }
  drawProgressDots(1014, 36, 10, 6);

  if (!currentQuestion && !feedback) maybeAskNearbyNpc();
  if (currentQuestion) drawQuestionCard(currentQuestion, activeNpc ? activeNpc.name : "小智教練");
  if (feedback) drawFeedback();
  if (poolComplete()) drawTransitionCard(
    "泳池探索完成！",
    "三位泳伴都完成了兩道挑戰。第二關出發尋找憋氣魔王，靠近他開始終極挑戰！",
    "前往終極挑戰"
  );
  drawHintToast();
}

function drawFinalScene() {
  drawHud("第二關・尋找憋氣魔王", `得分 ${score}`, `${finalAnswered} / 4`);
  if (!currentQuestion && !feedback) {
    drawDialogueBox(24, 92, 520, 112,
      "魔王在泳池另一端！用方向鍵或觸控按鈕移動，靠近他開始挑戰。");
  }
  drawDirectionalTrail();
  drawOwl(110, 279, 0.72);
  drawBoss(BOSS_SPOT.x, BOSS_SPOT.y);
  drawPlayer();
  if (!currentQuestion && !feedback && finalAnswered < finalQuestions.length &&
      dist(player.x, player.y, BOSS_SPOT.x, BOSS_SPOT.y) < 142) {
    currentQuestion = finalQuestions[finalAnswered];
    activeNpc = null;
    hintText = "";
  }
  if (!currentQuestion && !feedback && dist(player.x, player.y, BOSS_SPOT.x, BOSS_SPOT.y) < 180 &&
      finalAnswered < finalQuestions.length) {
    drawSpeechBubble(BOSS_SPOT.x, BOSS_SPOT.y - 145, "來接受挑戰！");
  }
  drawProgressDots(1014, 36, 10, 6 + finalAnswered);
  if (currentQuestion) drawQuestionCard(currentQuestion, "憋氣魔王");
  if (feedback) drawFeedback();
  if (finalAnswered >= finalQuestions.length && !feedback) {
    drawTransitionCard("你擊敗憋氣魔王了！", "答完四道安全挑戰，前往結算看看自己是否成為安全小泳將。", "查看任務結果");
  }
  drawHintToast();
}

function drawEnding() {
  drawShade();
  const passed = correctCount >= 7;
  if (passed) {
    const elapsed = millis() - endingStartedAt;
    drawSinkingBoss(elapsed);
    drawEndingWater(416, elapsed);
    drawEndingBubbles(elapsed);
    drawPanel(90, 62, 840, 286);
    drawPill("任務成功・安全小泳將", 148, 91, "#9de8d1");
    fill(249);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    setTextSize(43);
    text("你擊敗憋氣魔王！", 510, 161);
    textStyle(NORMAL);
    fill(207, 232, 236);
    setTextSize(23);
    text(`答對 ${correctCount} / 10 題　・　總分 ${score}`, 510, 218);
    fill(174, 237, 226);
    setTextSize(17);
    text("魔王沉入水中，安全小泳將任務完成！", 510, 294);
    drawButton("再玩一次", 396, 640, 228, 48, "#18a89b");
    return;
  }

  drawPanel(210, 102, 860, 514);
  drawPill("任務結束・再接再厲", 270, 160, "#ffd58f");
  fill(249);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  setTextSize(42);
  text("再練習一次，你會更棒！", 640, 247);
  textStyle(NORMAL);
  fill(207, 232, 236);
  setTextSize(23);
  text(`答對 ${correctCount} / 10 題　・　總分 ${score}`, 640, 314);
  drawOwl(640, 430, 0.9);
  drawDialogueBox(344, 500, 592, 82,
    "小智：記得呼救、不憋氣，並聽從救生員指示。");
  drawButton("再玩一次", 526, 590, 228, 48, "#18a89b");
}

function drawHud(title, scoreText, progress) {
  noStroke();
  fill(5, 37, 54, 194);
  rect(0, 0, GAME_W, 79);
  drawPill(title, 24, 19, "#a9f0da");
  textAlign(RIGHT, CENTER);
  textStyle(BOLD);
  setTextSize(18);
  fill(255);
  text(scoreText, 957, 39);
  fill(178, 229, 235);
  textStyle(NORMAL);
  setTextSize(15);
  text(progress, 1240, 39);
}

function drawPlayer() {
  const portrait = characterArt.player;
  if (portrait) {
    const bob = sin(frameCount * (player.moving ? 0.22 : 0.07)) * (player.moving ? 4 : 2);
    push();
    if (player.facing < 0) {
      translate(player.x * 2, 0);
      scale(-1, 1);
      image(portrait, player.x - 49, player.y - 126 + bob, 98, 123);
    } else {
      image(portrait, player.x - 49, player.y - 126 + bob, 98, 123);
    }
    pop();
    if (player.moving) {
      noStroke();
      fill(181, 249, 246, 165);
      ellipse(player.x - player.facing * 38, player.y - 12, 8, 4);
      ellipse(player.x - player.facing * 49, player.y - 20, 5, 3);
    }
  } else if (heroWalk && heroStop) {
    const sprite = player.moving ? heroWalk : heroStop;
    if (sprite) {
      const frameCountForSprite = player.moving ? 6 : 4;
      const frame = floor(frameCount / (player.moving ? 8 : 18)) % frameCountForSprite;
      push();
      if (player.facing < 0) {
        translate(player.x * 2, 0);
        scale(-1, 1);
        image(sprite, frame * 160, 0, 160, 200, player.x - 39, player.y - 100, 78, 98);
      } else {
        image(sprite, frame * 160, 0, 160, 200, player.x - 39, player.y - 100, 78, 98);
      }
      pop();
    } else {
      drawCharacter(player.x, player.y, [61, 147, 227], "小安", "玩家");
    }
  }
  drawPill("小安", player.x - 27, player.y - 147, "#ffffff");
}

function drawCharacter(x, y, color, name, role, completed, artScale) {
  const size = artScale || 1;
  push();
  noStroke();
  fill(0, 45);
  ellipse(x, y + 3, 73 * size, 13 * size);
  const artKey = name === "小安" ? "player" :
    name === "小海豚" ? "dolphin" :
    name === "阿波教練" || name === "阿波" ? "lifeguard" :
    name === "泡泡老師" || name === "泡泡" ? "teacher" : null;
  const portrait = artKey && characterArt[artKey];
  if (portrait) {
    const bob = sin(frameCount * 0.06 + x) * 2.5;
    image(portrait, x - 53 * size, y - 133 * size + bob, 106 * size, 132 * size);
  } else {
    translate(0, sin(frameCount * 0.06 + x) * 2.5);
    fill(color[0], color[1], color[2]);
    rect(x - 24, y - 53, 48, 47, 19);
    fill(255, 217, 168);
    ellipse(x, y - 66, 43, 43);
    fill(45, 50, 67);
    ellipse(x - 7, y - 69, 4, 6);
    ellipse(x + 7, y - 69, 4, 6);
    stroke(56, 48, 60);
    strokeWeight(2);
    noFill();
    arc(x, y - 59, 12, 8, 0, PI);
    noStroke();
    fill(255, 108, 91);
    arc(x, y - 79, 45, 23, PI, TWO_PI);
  }
  textStyle(BOLD);
  setTextSize(13);
  const nameWidth = textWidth(name) + 22;
  setTextSize(10);
  const roleLabel = completed ? "完成 ✓" : role;
  const roleWidth = textWidth(roleLabel) + 22;
  const labelWidth = Math.max(86 * size, nameWidth, roleWidth);
  fill(255, 255, 255, 218);
  rect(x - labelWidth / 2, y + 7, labelWidth, 37, 12);
  fill(27, 62, 79);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  setTextSize(13);
  text(name, x, y + 16);
  fill(64, 105, 117);
  textStyle(NORMAL);
  setTextSize(10);
  text(roleLabel, x, y + 32);
  textStyle(NORMAL);
  pop();
}

function drawOwl(x, y, size) {
  const portrait = characterArt.owl;
  if (portrait) {
    const bob = sin(frameCount * 0.055 + x) * 2.5;
    image(portrait, x - 47 * size, y - 112 * size + bob, 94 * size, 117 * size);
  } else if (owl) {
    const frame = floor(frameCount / 18) % 4;
    image(owl, frame * 160, 0, 160, 200, x - 38 * size, y - 75 * size, 76 * size, 95 * size);
  } else {
    fill(132, 103, 191);
    ellipse(x, y - 35, 75, 75);
    fill(255);
    ellipse(x - 15, y - 42, 23, 23);
    ellipse(x + 15, y - 42, 23, 23);
    fill(29);
    ellipse(x - 15, y - 42, 9, 9);
    ellipse(x + 15, y - 42, 9, 9);
  }
  drawPill("小智", x - 26 * size, y - 126 * size, "#eee0ff");
}

function drawBoss(x, y) {
  const bob = sin(frameCount * 0.065) * 3;
  const portrait = characterArt.boss;
  noStroke();
  fill(0, 55);
  ellipse(x, y + 3, 104, 18);
  if (portrait) {
    image(portrait, x - 67, y - 157 + bob, 134, 158);
  }
  drawPill("憋氣魔王", x - 51, y - 178 + bob, "#ffd2d4");
}

function drawSinkingBoss(elapsed) {
  const duration = 4200;
  const progress = constrain(elapsed / duration, 0, 1);
  if (progress >= 1 || !characterArt.boss) return;
  const eased = progress * progress;
  const scale = 1 - eased * 0.18;
  const x = 1130;
  const y = 407 + eased * 185;
  tint(255, 255 * (1 - progress * 0.35));
  image(characterArt.boss, x - 67 * scale, y - 157 * scale, 134 * scale, 158 * scale);
  noTint();
}

function drawEndingWater(surface, elapsed) {
  noStroke();
  fill(7, 91, 135, 238);
  rect(0, surface, GAME_W, GAME_H - surface);
  fill(19, 151, 174, 170);
  rect(0, surface, GAME_W, 10);
  stroke(166, 246, 232, 150);
  strokeWeight(3);
  const offset = (elapsed * 0.035) % 95;
  for (let x = -95 + offset; x < GAME_W + 95; x += 95) {
    noFill();
    arc(x, surface + 5, 42, 14, PI, TWO_PI);
  }
  noStroke();
}

function drawEndingBubbles(elapsed) {
  for (let index = 0; index < 7; index += 1) {
    const phase = (elapsed / 1150 + index * 0.17) % 1;
    const x = 1130 + sin(elapsed * 0.002 + index) * 24;
    const y = 590 - phase * 175;
    const diameter = 6 + (index % 3) * 3;
    noFill();
    stroke(197, 250, 243, 220 * (1 - phase * 0.35));
    strokeWeight(2);
    ellipse(x, y, diameter, diameter);
  }
  noStroke();
}

function drawDirectionalTrail() {
  for (let x = 285; x < BOSS_SPOT.x - 100; x += 190) {
    const bob = sin(frameCount * 0.06 + x) * 4;
    noStroke();
    fill(151, 238, 224, 185);
    ellipse(x, 434 + bob, 24, 24);
    fill(12, 86, 107, 230);
    triangle(x - 4, 428 + bob, x + 5, 434 + bob, x - 4, 440 + bob);
  }
}

function drawQuestionCard(question, asker) {
  drawShade();
  drawPanel(164, 85, 952, 620);
  drawPill(`第 ${question.id} 題　／　${asker}`, 204, 99, "#b9eedd");
  fill(250);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  setTextSize(27);
  const compact = isCompactView();
  drawWrapped(question.question, 206, 140, 862, compact ? 120 : 74, 35);
  textStyle(NORMAL);
  for (let index = 0; index < question.options.length; index += 1) {
    const y = (compact ? 266 : 236) + index * 75;
    let fillColor = [22, 75, 95, 235];
    if (feedback && answerLetters[index] === question.answer) fillColor = [33, 137, 106, 250];
    if (feedback && feedback.answer === answerLetters[index] && !feedback.correct) fillColor = [170, 72, 81, 250];
    noStroke();
    fill(...fillColor);
    rect(204, y, 870, 60, 13);
    fill(159, 235, 219);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    setTextSize(17);
    text(answerLetters[index], 233, y + 30);
    fill(248);
    textAlign(LEFT, TOP);
    textStyle(NORMAL);
    setTextSize(19);
    drawWrapped(question.options[index], 262, y + 10, 790, 44, 21);
  }
  if (feedback) {
    return;
  }
  if (hintText && millis() < hintUntil) {
    drawOwl(232, 630, 0.32);
    fill(222, 207, 255);
    textAlign(LEFT, TOP);
    setTextSize(12);
    drawWrapped(hintText, 270, 580, 766, 56, 20);
  } else {
    fill(179, 218, 227);
    textAlign(CENTER, CENTER);
    setTextSize(14);
    text("選項可點擊，或按鍵盤 1–4 作答　・　H / 請小智提示", 640, 604);
  }
}

function drawFeedback() {
  const color = feedback.correct ? [26, 128, 99] : [159, 66, 76];
  noStroke();
  fill(color[0], color[1], color[2], 245);
  rect(355, 558, 570, 49, 15);
  fill(255);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  setTextSize(isCompactView() ? 16 : 21);
  text(feedback.correct ? "答對了！ +10 分　🌟" : `答錯了　−3 分　正確答案：${feedback.answer}`, 640, 582);
  textStyle(NORMAL);
  fill(255);
  textAlign(LEFT, TOP);
  setTextSize(isCompactView() ? 12 : 15);
  drawWrapped(feedback.explanation, 205, 610, 870, 78, 20);
}

function drawTransitionCard(title, message, buttonLabel) {
  drawShade();
  drawPanel(265, 178, 750, 352);
  drawPill("任務進度更新", 328, 220, "#b8efd9");
  fill(250);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  setTextSize(38);
  text(title, 640, 292);
  textStyle(NORMAL);
  fill(199, 228, 235);
  setTextSize(isCompactView() ? 14 : 18);
  textAlign(CENTER, TOP);
  drawWrapped(message, 640, 333, 570, 95, 25);
  drawButton(buttonLabel, 488, 437, 304, 55, "#18a89b");
}

function drawDialogueBox(x, y, width, height, message) {
  noStroke();
  fill(5, 37, 54, 224);
  rect(x, y, width, height, 15);
  fill(244, 251, 250);
  textAlign(LEFT, TOP);
  const compactText = isCompactView() && width < 600;
  setTextSize(compactText ? 13 : 17);
  drawWrapped(message, x + 20, y + 12, width - 40, height - 24, compactText ? 20 : 27);
}

function drawSpeechBubble(x, y, message) {
  textStyle(BOLD);
  setTextSize(14);
  const width = Math.max(108, textWidth(message) + 24);
  noStroke();
  fill(255, 255, 255, 245);
  rect(x - width / 2, y - 19, width, 38, 13);
  triangle(x - 8, y + 17, x + 8, y + 17, x, y + 25);
  fill(21, 81, 95);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  text(message, x, y);
  textStyle(NORMAL);
}

function drawProgressDots(x, y, total, completed) {
  for (let index = 0; index < total; index += 1) {
    noStroke();
    if (index < completed) fill(87, 226, 186);
    else fill(235, 250, 250, 125);
    ellipse(x + index * 22, y, 12, 12);
  }
}

function drawButton(label, x, y, width, height, color) {
  noStroke();
  fill(color);
  rect(x, y, width, height, 15);
  fill(255);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  setTextSize(20);
  text(label, x + width / 2, y + height / 2);
  textStyle(NORMAL);
}

function drawPill(label, x, y, color) {
  textStyle(BOLD);
  setTextSize(14);
  const width = textWidth(label) + 27;
  noStroke();
  fill(11, 45, 61, 220);
  rect(x, y, width, 29, 15);
  fill(color);
  textAlign(LEFT, CENTER);
  text(label, x + 13, y + 15);
  textStyle(NORMAL);
}

function drawPanel(x, y, width, height) {
  noStroke();
  fill(4, 32, 49, 239);
  rect(x, y, width, height, 24);
  noFill();
  stroke(177, 229, 230, 75);
  strokeWeight(1);
  rect(x + 1, y + 1, width - 2, height - 2, 24);
  noStroke();
}

function drawShade() {
  noStroke();
  fill(3, 22, 36, 150);
  rect(0, 0, GAME_W, GAME_H);
}

function drawWrapped(message, x, y, maxWidth, maxHeight, lineHeight) {
  const initialSize = textSize();
  const preferredLineHeight = lineHeight * textScale();
  const wrapLines = () => {
    const lines = [];
    let line = "";
    for (const character of Array.from(message)) {
      const next = line + character;
      if (textWidth(next) > maxWidth && line) {
        lines.push(line);
        line = character;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  let lines = wrapLines();
  let size = initialSize;
  let lineHeightFit = Math.min(preferredLineHeight, size * 1.3);
  while (lines.length > Math.max(1, floor(maxHeight / lineHeightFit)) && size > initialSize * 0.62) {
    size *= 0.9;
    textSize(size);
    lines = wrapLines();
    lineHeightFit = Math.min(preferredLineHeight, size * 1.3);
  }
  textSize(size);
  lineHeightFit = Math.min(preferredLineHeight, size * 1.3);
  const maxLines = Math.max(1, floor(maxHeight / lineHeightFit));
  lines.slice(0, maxLines).forEach((item, index) => text(item, x, y + index * lineHeightFit));
}

function isCompactView() {
  return window.innerWidth < 640;
}

function textScale() {
  return isCompactView() ? 1.65 : 1;
}

function setTextSize(size) {
  textSize(size * textScale());
}

function maybeAskNearbyNpc() {
  if (poolComplete()) return;
  const npc = NPC_SPOTS.find((spot) =>
    poolAnswered[spot.name] < 2 && dist(player.x, player.y, spot.x, spot.y) < 112
  );
  if (!npc) return;
  const question = poolQuestions.find((item) =>
    item.asker === npc.name && !item.asked
  );
  if (!question) return;
  question.asked = true;
  currentQuestion = question;
  activeNpc = npc;
  hintText = "";
}

function answerQuestion(index) {
  if (!currentQuestion || feedback || index < 0 || index > 3) return;
  const answer = answerLetters[index];
  const correct = answer === currentQuestion.answer;
  score = max(0, score + (correct ? 10 : -3));
  if (correct) {
    correctCount += 1;
    playSound(audioCorrect);
  } else {
    playWrongSound();
  }
  feedback = {
    answer,
    correct,
    explanation: currentQuestion.explanation,
    resolvedAt: millis()
  };
}

function playSound(audio) {
  audio.currentTime = 0;
  audio.play().catch((error) => {
    console.warn("Could not play the answer sound.", error);
    hintText = "音效無法播放，請檢查裝置音量。";
    hintUntil = millis() + 3500;
  });
}

function playWrongSound() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) {
    console.warn("Web Audio is unavailable; the incorrect-answer sound was skipped.");
    hintText = "音效無法播放，請檢查裝置音量。";
    hintUntil = millis() + 3500;
    return;
  }
  const context = new AudioContextType();
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  const now = context.currentTime;
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(230, now);
  oscillator.frequency.exponentialRampToValueAtTime(125, now + 0.26);
  volume.gain.setValueAtTime(0.001, now);
  volume.gain.exponentialRampToValueAtTime(0.18, now + 0.025);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.addEventListener("ended", () => context.close(), { once: true });
  oscillator.start(now);
  oscillator.stop(now + 0.32);
}

function updateFeedback() {
  if (!feedback || millis() - feedback.resolvedAt < 1750) return;
  if (scene === "pool" && activeNpc) {
    poolAnswered[activeNpc.name] += 1;
  } else if (scene === "final") {
    finalAnswered += 1;
  }
  currentQuestion = null;
  activeNpc = null;
  feedback = null;
  hintText = "";
}

function showHint() {
  if (currentQuestion) {
    hintText = `小智提示：${currentQuestion.hint}`;
  } else if (scene === "pool") {
    hintText = "小智提示：先靠近一位還沒完成挑戰的泳伴，走進光圈就能開始答題。";
  } else if (scene === "final") {
    hintText = "小智提示：沿著水道上的箭頭往右游，靠近紅紫色的憋氣魔王就能開始挑戰！";
  } else {
    hintText = "小智提示：仔細閱讀情境，選擇最能保護自己與同伴的做法。";
  }
  hintUntil = millis() + 10000;
}

function drawHintToast() {
  if (hintText && millis() < hintUntil && !currentQuestion) {
    noStroke();
    fill(50, 33, 87, 232);
    rect(260, 565, 760, 92, 14);
    fill(255);
    textAlign(LEFT, TOP);
    setTextSize(14);
    drawWrapped(hintText, 286, 580, 708, 62, 22);
  }
}

function poolComplete() {
  return Object.values(poolAnswered).every((count) => count >= 2);
}

function shuffle(items) {
  const result = items.slice();
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = floor(random(index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function keyPressed() {
  if (scene === "intro" && (keyCode === ENTER || key === " ")) startGame();
  if (scene === "ending" && (keyCode === ENTER || key === " ")) restartGame();
  if (key === "h" || key === "H") showHint();
  if (key >= "1" && key <= "4") answerQuestion(Number(key) - 1);
  if (keyCode === ESCAPE && feedback) {
    feedback.resolvedAt = millis() - 1750;
    updateFeedback();
  }
  return false;
}

function keyReleased() {
  return false;
}

function mousePressed() {
  if (scene === "intro" && inside(mouseX, mouseY, 508, 550, 264, 75)) {
    startGame();
    return false;
  }
  if (scene === "pool" && poolComplete() && inside(mouseX, mouseY, 450, 420, 380, 100)) {
    scene = "final";
    player.x = 80;
    player.y = 550;
    player.moving = false;
    currentQuestion = null;
    activeNpc = null;
    feedback = null;
    return false;
  }
  if (scene === "final" && finalAnswered >= finalQuestions.length && !feedback) {
    scene = "ending";
    endingStartedAt = millis();
    return false;
  }
  if (scene === "ending") {
    const successButton = correctCount >= 7 && inside(mouseX, mouseY, 396, 640, 228, 48);
    const retryButton = correctCount < 7 && inside(mouseX, mouseY, 500, 590, 280, 60);
    if (successButton || retryButton) {
      restartGame();
      return false;
    }
  }
  if (currentQuestion && !feedback) {
    for (let index = 0; index < 4; index += 1) {
      const optionTop = isCompactView() ? 260 : 230;
      if (inside(mouseX, mouseY, 195, optionTop + index * 75, 890, 72)) {
        answerQuestion(index);
        break;
      }
    }
  }
  return false;
}

function startGame() {
  scene = "pool";
  player.x = 780;
  player.y = 550;
  currentQuestion = null;
  feedback = null;
  hintText = "";
}

function restartGame() {
  scene = "intro";
  score = 0;
  correctCount = 0;
  endingStartedAt = 0;
  finalAnswered = 0;
  poolAnswered = { "小海豚": 0, "阿波教練": 0, "泡泡老師": 0 };
  poolQuestions = shuffle(questions.filter((question) => question.stage === "pool"));
  finalQuestions = shuffle(questions.filter((question) => question.stage === "final"));
  poolQuestions.concat(finalQuestions).forEach((question) => delete question.asked);
  currentQuestion = null;
  activeNpc = null;
  feedback = null;
  hintText = "";
  player.x = 780;
  player.y = 550;
}

function inside(x, y, left, top, width, height) {
  return x >= left && x <= left + width && y >= top && y <= top + height;
}

function updatePlayer() {
  if ((scene !== "pool" && scene !== "final") || currentQuestion || feedback ||
      (scene === "pool" && poolComplete()) || (scene === "final" && finalAnswered >= finalQuestions.length)) {
    player.moving = false;
    return;
  }
  let horizontal = 0;
  let vertical = 0;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || touchKeys.has("ArrowLeft")) horizontal -= 1;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || touchKeys.has("ArrowRight")) horizontal += 1;
  if (keyIsDown(UP_ARROW) || keyIsDown(87) || touchKeys.has("ArrowUp")) vertical -= 1;
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83) || touchKeys.has("ArrowDown")) vertical += 1;
  player.moving = horizontal !== 0 || vertical !== 0;
  if (player.moving) {
    const movement = 3.8 / (horizontal !== 0 && vertical !== 0 ? Math.SQRT2 : 1);
    player.x = constrain(player.x + horizontal * movement, 48, GAME_W - 48);
    player.y = constrain(player.y + vertical * movement, 405, 588);
    if (horizontal !== 0) player.facing = horizontal;
  }
}

