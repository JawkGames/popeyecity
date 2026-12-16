// Alpha sprite sheets. Crops are in source pixels, anchored at the feet.
const names = ["bruiser","kicker","strongman","hood","captain","kit-runner"];
const crops = [
  [[55,6,222,309],[412,6,140,308],[686,6,219,308],[1046,10,128,304],[18,341,262,281],[324,341,313,248],[672,341,222,281],[1003,343,191,277],[33,640,242,292],[342,641,256,291],[643,646,293,286],[970,644,237,288],[40,954,226,296],[350,954,224,295],[667,959,214,289],[981,943,209,301]],
  [[58,5,214,307],[427,4,94,308],[681,7,223,305],[1048,4,122,308],[17,346,275,271],[334,337,311,244],[689,330,212,287],[978,337,252,280],[52,633,232,302],[379,628,174,306],[639,629,296,306],[1018,627,144,306],[52,947,228,298],[362,954,220,291],[669,950,222,294],[979,937,194,278]],
  [[39,6,236,304],[406,3,129,307],[657,7,257,303],[1030,3,134,307],[7,345,298,274],[311,331,322,229],[651,329,273,289],[984,337,231,280],[35,636,242,294],[337,636,266,294],[645,636,301,294],[976,636,242,294],[43,951,228,303],[356,957,228,297],[674,955,230,299],[979,945,209,285]],
  [[56,5,217,302],[410,5,119,303],[683,7,202,301],[1040,6,119,302],[21,338,241,281],[323,334,296,238],[689,324,200,296],[985,327,234,290],[30,634,244,300],[351,634,239,300],[661,637,264,297],[977,636,237,298],[41,946,228,303],[357,949,226,300],[672,948,209,302],[1006,941,159,291]],
  [[75,4,196,305],[428,3,100,306],[693,4,210,305],[1042,4,125,305],[16,334,266,284],[332,326,294,243],[682,319,239,298],[1000,331,230,287],[20,634,255,301],[334,632,254,303],[627,635,334,300],[963,635,254,300],[36,947,236,306],[348,951,238,301],[662,951,222,299],[980,936,215,290]],
  [[45,8,222,303],[374,7,161,303],[669,8,228,303],[1011,9,159,301],[23,344,258,272],[325,331,304,245],[704,326,206,292],[1003,339,224,279],[37,637,235,298],[350,635,228,299],[641,636,300,298],[981,635,226,299],[38,949,235,300],[360,954,226,295],[642,951,267,298],[1004,936,196,306]]
];
const sheets = [];
const bossLooks = [2, 4, 3, 0, 3, 4, 2, 0, 1, 4];
const regularLooks = {0: 0, 4: 1, 7: 2, 6: 3, 2: 4};

export function loadFighters(scene) {
  for (const name of names) scene.load.image(name, "fighters/" + name + ".png");
}
export function prepareFighters(scene) {
  names.forEach((name, i) => {
    sheets[i] = scene.textures.get(name).getSourceImage();
  });
}

export function choosePose(u, fight) {
  if (u.art === "c22" || u.id < -1) return null;
  if (!fight) {
    const boss = /^k(1[5-9]|2[0-4])$/.test(u.art);
    if (boss) return [bossLooks[Number(u.art.slice(1)) - 15], 12];
    return [5, ({ k1: 5, k2: 10, k3: 15, m14: 14, m15: 12 })[u.art] ?? 12];
  }
  const player = u === fight.hero;
  const sheet = player ? 5 : u.id >= 24 ? bossLooks[u.id - 24] : regularLooks[u.id];
  let index = 12;
  if (player && fight.hit > 0) {
    const phase = fight.hit / Math.max(0.001, u.cd);
    index = phase > 0.62 ? 9 : phase > 0.29 ? 10 : 11;
    if (u.art === 'k3' || u.art === 'm6') index = phase > 0.29 ? 15 : 11;
  } else if (!player && u.move > 0) {
    index = u.move > 0.1 ? 10 : 11;
  } else if (!player && u.warn > 0) {
    index = u.warn > 0.2 ? 8 : 9;
  } else if (player ? u.art === 'k4' : u.flash > 0) index = 14;
  else if (player && fight.heldEnemy) index = 9;
  else if (player && fight.guard) index = 13;
  else if (player && fight.air > 0) index = 15;
  else if (u.stride > 0) {
    const rate = u.running ? 12 : 8;
    index = (u.running ? 4 : 0) + (Math.floor(u.stride * rate) % 4);
  }
  return [sheet, index];
}

export function paintFighter(ctx, u, size, fight, time) {
  const pose = choosePose(u, fight);
  if (!pose) return false;
  const [sheet, frame] = pose;
  const [x,y,w,h] = crops[sheet][frame];
  const scale = size * 0.94 / crops[sheet][12][3];
  const width = w * scale;
  const rise = frame === 5 ? size * 0.08 : 0;
  const height = h * scale;
  const reach = frame === 10 ? width * 0.17 : 0;
  ctx.drawImage(sheets[sheet], x, y, w, h, reach - width / 2, -height - rise, width, height);
  return true;
}
