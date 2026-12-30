const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Personality translation mapping
const personalityMap = {
  '冷静': '冷靜',
  '狂気': '狂亂',
  '純粋': '天真',
  '活発': '活潑',
  '憂鬱': '憂鬱'
};

// Race translation mapping
const raceMap = {
  'エルフ': '精靈',
  '妖精': '妖精',
  '獣人': '獸人',
  '幽霊': '幽靈',
  '魔女': '魔女',
  '精霊': '魔靈',
  '竜族': '龍族'
};

// Deploy row translation mapping (Japanese strategy site)
const deployRowMap = {
  '前列': '前排',
  '中列': '中排',
  '後列': '後排',
  '全ての列': '全排'
};

// Board cell type mapping
const tileTypeMap = {
  '攻撃': 'attack',
  '会心': 'crit',
  'HP': 'hp',
  '抵抗': 'critResist',
  '防御': 'defense'
};

// Override Chinese names when the Japanese strategy site hasn't translated cn_name yet
const cnNameOverrides = {
  'オパール': '歐泊'
};

// Explicit mapping: Japanese name -> Loot & Waifus image slug (without .webp)
const nameOverrides = {
  'イド': 'ed',
  'レイジー': 'layze',
  'ベル': 'veroo',
  'リッツ': 'leets',
  'リニュア': 'renewa',
  'ルポ': 'rufo',
  'パトラ': 'patula',
  'ミンス': 'mynx',
  'ブランセ': 'blanchet',
  'ダーヤ': 'daya',
  'ティグ': 'tig',
  'ルード': 'rude',
  'セリーネ': 'selinne',
  'チョッピー': 'chopi',
  'シオン・ザ・DB': 'xion',
  'マエストロMK2': 'maestro',
  'キャロット': 'kyarot',
  'キュウイ': 'kyuri',
  'シェイディ': 'shady',
  'ロレット': 'rollet',
  'ピラ': 'pira',
  'シェルム': 'sherum',
  'バリエ': 'barie',
  'ジョアン': 'joan',
  'レーテー': 'lethe',
  'コミー（水着）': 'kommy-swimsuit',
  'グウィン': 'gwynn',
  'ポラン': 'polan',
  'スピッキー（メイド）': 'speaki-maid',
  'リオン': 'leone',
  'オパール': 'opal'
};

function hasJapaneseOrChinese(str) {
  return /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(str || '');
}

function normalizeAsciiSlug(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
}

function katakanaToRomaji(text) {
  const map = {
    'ア': 'a', 'イ': 'i', 'ウ': 'u', 'エ': 'e', 'オ': 'o',
    'カ': 'ka', 'キ': 'ki', 'ク': 'ku', 'ケ': 'ke', 'コ': 'ko',
    'サ': 'sa', 'シ': 'shi', 'ス': 'su', 'セ': 'se', 'ソ': 'so',
    'タ': 'ta', 'チ': 'chi', 'ツ': 'tsu', 'テ': 'te', 'ト': 'to',
    'ナ': 'na', 'ニ': 'ni', 'ヌ': 'nu', 'ネ': 'ne', 'ノ': 'no',
    'ハ': 'ha', 'ヒ': 'hi', 'フ': 'fu', 'ヘ': 'he', 'ホ': 'ho',
    'マ': 'ma', 'ミ': 'mi', 'ム': 'mu', 'メ': 'me', 'モ': 'mo',
    'ヤ': 'ya', 'ユ': 'yu', 'ヨ': 'yo',
    'ラ': 'ra', 'リ': 'ri', 'ル': 'ru', 'レ': 're', 'ロ': 'ro',
    'ワ': 'wa', 'ヲ': 'o', 'ン': 'n',
    'ガ': 'ga', 'ギ': 'gi', 'グ': 'gu', 'ゲ': 'ge', 'ゴ': 'go',
    'ザ': 'za', 'ジ': 'ji', 'ズ': 'zu', 'ゼ': 'ze', 'ゾ': 'zo',
    'ダ': 'da', 'ヂ': 'ji', 'ヅ': 'zu', 'デ': 'de', 'ド': 'do',
    'バ': 'ba', 'ビ': 'bi', 'ブ': 'bu', 'ベ': 'be', 'ボ': 'bo',
    'パ': 'pa', 'ピ': 'pi', 'プ': 'pu', 'ペ': 'pe', 'ポ': 'po',
    'ヴ': 'v',
    'ァ': 'a', 'ィ': 'i', 'ゥ': 'u', 'ェ': 'e', 'ォ': 'o',
    'ャ': 'ya', 'ュ': 'yu', 'ョ': 'yo',
    'ッ': ''
  };

  let res = '';
  let i = 0;
  while (i < text.length) {
    const char = text[i];
    const nextChar = text[i + 1] || '';

    if (nextChar === 'ャ' || nextChar === 'ュ' || nextChar === 'ョ' || nextChar === 'ィ' || nextChar === 'ェ') {
      const romajiBase = map[char] || '';
      const romajiSmall = map[nextChar] || '';
      if (romajiBase.endsWith('i') && romajiSmall.startsWith('y')) {
        res += romajiBase.slice(0, -1) + romajiSmall.slice(1);
      } else {
        res += romajiBase + romajiSmall;
      }
      i += 2;
      continue;
    }

    if (char === 'ー') {
      if (res.length > 0) {
        res += res[res.length - 1];
      }
      i++;
      continue;
    }

    res += map[char] !== undefined ? map[char] : char;
    i++;
  }
  return res.toLowerCase();
}

function getEditDistance(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          Math.min(
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          )
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// Parse Loot & Waifus character card CSS classes into normalized metadata
function parseLootClasses(classList) {
  const c = new Set(classList);
  const deployRow = c.has('front') ? '前排'
    : c.has('middle') ? '中排'
    : c.has('back') ? '後排'
    : c.has('all-rows') ? '全排'
    : null;
  const attackType = c.has('physical') ? '物理'
    : c.has('magic') ? '魔法'
    : null;
  const role = c.has('tank') ? '坦克'
    : c.has('support') ? '輔助'
    : c.has('dps') ? '輸出'
    : null;
  const stars = c.has('ssr') ? 3
    : c.has('sr') ? 2
    : c.has('r') ? 1
    : null;
  const personality = c.has('composed') ? '冷靜'
    : c.has('madness') ? '狂亂'
    : c.has('innocence') ? '天真'
    : c.has('vivacious') ? '活潑'
    : c.has('depressed') ? '憂鬱'
    : null;
  return { deployRow, attackType, role, stars, personality };
}

function parseStrategyStars(raw) {
  if (!raw) return null;
  const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(num) && num >= 1 && num <= 3 ? num : null;
}

// Find matching Loot & Waifus entry for a strategy site character
function findLootMatch(extChar, existingChar, lootList) {
  if (!lootList.length) return null;

  // 1. Explicit Japanese name -> slug override
  const overrideSlug = nameOverrides[extChar.名前];
  if (overrideSlug) {
    const cleanOverride = overrideSlug.toLowerCase();
    const byOverride = lootList.find(
      x => x.slug === cleanOverride || x.enName.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanOverride.replace(/[^a-z0-9]/g, '')
    );
    if (byOverride) return byOverride;
  }

  // 2. Existing ASCII image slug match
  if (existingChar && existingChar.image && !hasJapaneseOrChinese(existingChar.image)) {
    const existingSlug = existingChar.image.toLowerCase();
    const bySlug = lootList.find(x => x.slug === existingSlug);
    if (bySlug) return bySlug;
  }

  // 3. Existing English name match
  if (existingChar && existingChar.en && !hasJapaneseOrChinese(existingChar.en)) {
    const existingEn = existingChar.en.toLowerCase().replace(/[^a-z0-9]/g, '');
    const byEn = lootList.find(x => x.enName.toLowerCase().replace(/[^a-z0-9]/g, '') === existingEn);
    if (byEn) return byEn;
  }

  // 4. Fuzzy phonetic match on romanized Katakana
  const romanizedJa = katakanaToRomaji(extChar.名前).replace(/[^a-z0-9]/g, '');
  if (!romanizedJa) return null;

  let bestItem = null;
  let minDistance = Infinity;

  for (const item of lootList) {
    const cleanEn = item.enName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const dist = getEditDistance(romanizedJa, cleanEn);
    if (dist < minDistance) {
      minDistance = dist;
      bestItem = item;
    }
  }

  const maxDist = romanizedJa.length >= 5 ? 3 : 2;
  return minDistance <= maxDist ? bestItem : null;
}

// Utility to download image and convert to WebP
async function downloadAndConvertImage(url, destPath) {
  if (fs.existsSync(destPath)) {
    fs.unlinkSync(destPath);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  await sharp(buffer)
    .webp({ quality: 90 })
    .toFile(destPath);
}

// Convert tiles list from strategy site format to layer lists
function convertTilesToBoard(tiles) {
  const layer1 = [];
  const layer2 = [];
  const layer3 = [];

  if (tiles) {
    for (const tile of tiles) {
      const type = tileTypeMap[tile.type];
      if (type) {
        if (tile.board === 1 && !layer1.includes(type)) layer1.push(type);
        if (tile.board === 2 && !layer2.includes(type)) layer2.push(type);
        if (tile.board === 3 && !layer3.includes(type)) layer3.push(type);
      }
    }
  }
  return { layer1, layer2, layer3 };
}

async function ensurePortrait(extChar, matchedLoot, fallbackImageName, forceDownload = false) {
  const destDir = path.join(__dirname, '../public/assets/characters');
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  // Primary source: Loot & Waifus (using its EXACT imgRelativeUrl & slug)
  if (matchedLoot) {
    const slug = matchedLoot.slug;
    const destImgPath = path.join(destDir, `${slug}.webp`);

    if (!forceDownload && fs.existsSync(destImgPath)) {
      return { downloaded: true, changed: false, imageName: slug, source: 'local' };
    }

    const imgUrl = matchedLoot.imgRelativeUrl.startsWith('http')
      ? matchedLoot.imgRelativeUrl
      : `https://lootandwaifus.com${matchedLoot.imgRelativeUrl}`;

    try {
      console.log(`Downloading chibi portrait from lootandwaifus: ${imgUrl} -> ${slug}.webp`);
      await downloadAndConvertImage(imgUrl, destImgPath);
      return { downloaded: true, changed: true, imageName: slug, source: 'lootandwaifus' };
    } catch (err) {
      console.error(`Failed to download chibi from lootandwaifus (${imgUrl}):`, err.message);
    }
  }

  // Fallback: strategy site icon (only if Loot & Waifus has no match or failed)
  const safeFallbackName = normalizeAsciiSlug(fallbackImageName) || fallbackImageName;
  const fallbackDestPath = path.join(destDir, `${safeFallbackName}.webp`);
  if (!forceDownload && fs.existsSync(fallbackDestPath)) {
    return { downloaded: true, changed: false, imageName: safeFallbackName, source: 'local-fallback' };
  }

  const fallbackUrl = `https://trickcal-strategy.pages.dev/assets/icons/${encodeURIComponent(extChar.名前)}.png`;
  try {
    console.warn(`Fallback: Downloading portrait from Japanese strategy site for ${extChar.cn_name} (${extChar.名前}): ${fallbackUrl}`);
    await downloadAndConvertImage(fallbackUrl, fallbackDestPath);
    return { downloaded: true, changed: true, imageName: safeFallbackName, source: 'strategy-fallback' };
  } catch (err) {
    console.error(`Failed to download fallback portrait for ${extChar.cn_name}:`, err.message);
    return { downloaded: false, changed: false, imageName: safeFallbackName, source: 'none' };
  }
}

async function main() {
  const strategyUrl = 'https://trickcal-strategy.pages.dev/board/manager';
  const lootUrl = 'https://lootandwaifus.com/trickcal-chibi-go-characters/';

  console.log(`Fetching active characters list from: ${strategyUrl}`);

  try {
    // 1. Fetch Japanese Strategy Board site
    const strategyRes = await fetch(strategyUrl);
    if (!strategyRes.ok) throw new Error(`HTTP error fetching strategy site: ${strategyRes.status}`);
    const strategyHtml = await strategyRes.text();

    const strategyMatch = strategyHtml.match(/const\s+characters\s*=\s*(\[[\s\S]*?\])\s*;/);
    if (!strategyMatch) throw new Error('Could not find characters variable in strategy site HTML');
    const extCharacters = JSON.parse(strategyMatch[1]);
    console.log(`Successfully fetched ${extCharacters.length} characters from strategy site.`);

    // 2. Fetch Loot & Waifus site for exact image URLs, English names, and metadata
    let lootList = [];
    try {
      console.log(`Fetching English chibis list from: ${lootUrl}`);
      const lootRes = await fetch(lootUrl);
      if (lootRes.ok) {
        const lootHtml = await lootRes.text();
        const regex = /<a[^>]*class="([^"]*)"[^>]*data-character-name="([^"]+)"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"/g;
        let match;
        while ((match = regex.exec(lootHtml)) !== null) {
          const classes = match[1].replace(/\s+/g, ' ').trim().split(' ');
          const enName = match[2].trim();
          const imgRelativeUrl = match[3].trim();
          const slug = imgRelativeUrl.split('/').pop().replace(/\.webp$/i, '').toLowerCase();
          lootList.push({
            enName,
            imgRelativeUrl,
            slug,
            meta: parseLootClasses(classes)
          });
        }
        console.log(`Successfully fetched ${lootList.length} chibis from English strategy site.`);
      } else {
        console.warn(`Loot and Waifus returned status ${lootRes.status}, skipping English sync fallback`);
      }
    } catch (err) {
      console.warn(`Failed to fetch English chibis list, skipping English sync fallback:`, err.message);
    }

    // 3. Load local database files
    const charPath = path.join(__dirname, '../public/shared/characters.json');
    const boardPath = path.join(__dirname, '../public/board/data.json');
    const destDir = path.join(__dirname, '../public/assets/characters');

    const chars = JSON.parse(fs.readFileSync(charPath, 'utf8'));
    const boardData = JSON.parse(fs.readFileSync(boardPath, 'utf8'));

    // Apply Chinese name overrides (for characters still in Japanese on strategy site)
    const resolveCnName = extChar => cnNameOverrides[extChar.cn_name] || extChar.cn_name;
    const activeCnNames = new Set(extCharacters.map(resolveCnName));

    // Clean up characters and boards that are no longer active on the strategy site
    let cleanedCount = 0;
    for (const cnName of Object.keys(chars)) {
      if (!activeCnNames.has(cnName)) {
        delete chars[cnName];
        delete boardData.characterBoards[cnName];
        cleanedCount++;
      }
    }
    for (const cnName of Object.keys(boardData.characterBoards)) {
      if (!activeCnNames.has(cnName)) {
        delete boardData.characterBoards[cnName];
        cleanedCount++;
      }
    }
    if (cleanedCount > 0) {
      console.log(`Cleaned up ${cleanedCount} inactive/variant characters from database.`);
    }

    let addedCount = 0;
    let updatedCount = 0;
    let imageUpdatedCount = 0;

    for (const extChar of extCharacters) {
      const cnName = resolveCnName(extChar);
      const newBoard = convertTilesToBoard(extChar.tiles);
      const existingChar = chars[cnName] || null;
      const matchedLoot = findLootMatch(extChar, existingChar, lootList);

      const strategyDeployRow = deployRowMap[extChar['配置列']] || null;
      const strategyStars = parseStrategyStars(extChar['★の数']);
      const strategyPersonality = personalityMap[extChar['性格']] || null;
      const strategyRace = raceMap[extChar['種族']] || '???';
      const lootMeta = matchedLoot ? matchedLoot.meta : {};

      const resolvedDeployRow = strategyDeployRow || lootMeta.deployRow || '中排';
      const resolvedStars = lootMeta.stars || strategyStars || 3;
      const resolvedPersonality = strategyPersonality || lootMeta.personality || '天真';
      const resolvedAttackType = lootMeta.attackType || (['魔女', '幽靈', '妖精'].includes(strategyRace) ? '魔法' : '物理');
      const resolvedRole = lootMeta.role || '輸出';

      if (existingChar) {
        let charChanged = false;

        // Always ensure board configuration is updated/active
        const oldBoardStr = JSON.stringify(boardData.characterBoards[cnName]);
        const newBoardStr = JSON.stringify(newBoard);
        if (oldBoardStr !== newBoardStr) {
          boardData.characterBoards[cnName] = newBoard;
          charChanged = true;
        }

        // Sync metadata if outdated or missing
        if (matchedLoot) {
          const needReDownload = existingChar.image !== matchedLoot.slug;
          if (needReDownload) {
            const imgRes = await ensurePortrait(extChar, matchedLoot, existingChar.image, true);
            if (imgRes.downloaded && imgRes.imageName === matchedLoot.slug) {
              console.log(`Updated image slug for ${cnName}: ${existingChar.image} -> ${matchedLoot.slug}`);
              existingChar.image = matchedLoot.slug;
              charChanged = true;
              imageUpdatedCount++;
            }
          } else {
            const imgRes = await ensurePortrait(extChar, matchedLoot, existingChar.image, false);
            if (imgRes.changed) imageUpdatedCount++;
          }

          if (!existingChar.en || hasJapaneseOrChinese(existingChar.en)) {
            existingChar.en = matchedLoot.enName;
            charChanged = true;
          }
          if (lootMeta.attackType && existingChar.attackType !== lootMeta.attackType) {
            existingChar.attackType = lootMeta.attackType;
            charChanged = true;
          }
          if (lootMeta.role && existingChar.role !== lootMeta.role) {
            existingChar.role = lootMeta.role;
            charChanged = true;
          }
          if (lootMeta.stars && existingChar.stars !== lootMeta.stars) {
            existingChar.stars = lootMeta.stars;
            charChanged = true;
          }
        } else {
          const imgRes = await ensurePortrait(extChar, null, existingChar.image, false);
          if (imgRes.changed) imageUpdatedCount++;
        }

        if (existingChar.ja !== extChar.名前) {
          existingChar.ja = extChar.名前;
          charChanged = true;
        }
        if (strategyDeployRow && existingChar.deployRow !== strategyDeployRow) {
          existingChar.deployRow = strategyDeployRow;
          charChanged = true;
        } else if (!strategyDeployRow && lootMeta.deployRow && existingChar.deployRow !== lootMeta.deployRow) {
          existingChar.deployRow = lootMeta.deployRow;
          charChanged = true;
        }
        if (strategyStars && !lootMeta.stars && existingChar.stars !== strategyStars) {
          existingChar.stars = strategyStars;
          charChanged = true;
        }

        if (charChanged) updatedCount++;
      } else {
        // Brand-new character!
        console.log(`New character detected: ${cnName} (${extChar.名前})`);
        const imgRes = await ensurePortrait(extChar, matchedLoot, cnName, true);
        if (imgRes.changed) imageUpdatedCount++;

        chars[cnName] = {
          name: cnName,
          en: matchedLoot ? matchedLoot.enName : extChar.名前,
          image: imgRes.imageName.toLowerCase(),
          ja: extChar.名前,
          personality: resolvedPersonality,
          stars: resolvedStars,
          attackType: resolvedAttackType,
          deployRow: resolvedDeployRow,
          role: resolvedRole,
          race: strategyRace,
          zh_tw: cnName,
          zh_cn: cnName
        };

        boardData.characterBoards[cnName] = newBoard;
        addedCount++;
      }
    }

    // Clean up orphaned portrait files not referenced by any active character
    let removedImages = 0;
    if (fs.existsSync(destDir)) {
      const referencedFiles = new Set(
        Object.values(chars).map(c => `${(c.image || '').toLowerCase()}.webp`)
      );
      for (const file of fs.readdirSync(destDir)) {
        if (file.endsWith('.webp') && !referencedFiles.has(file.toLowerCase())) {
          fs.unlinkSync(path.join(destDir, file));
          console.log(`Removed unused portrait: ${file}`);
          removedImages++;
        }
      }
    }

    // Write changes back to database files if there are updates or cleanups
    if (addedCount > 0 || updatedCount > 0 || cleanedCount > 0) {
      fs.writeFileSync(charPath, JSON.stringify(chars, null, 2), 'utf8');
      fs.writeFileSync(boardPath, JSON.stringify(boardData, null, 2), 'utf8');
      console.log(
        `Sync completed! Added ${addedCount}, updated ${updatedCount}, cleaned ${cleanedCount} inactive, downloaded ${imageUpdatedCount} images, removed ${removedImages} unused images.`
      );
    } else if (imageUpdatedCount > 0 || removedImages > 0) {
      console.log(`Images synced! Downloaded ${imageUpdatedCount} images, removed ${removedImages} unused images.`);
    } else {
      console.log('No updates found, local database is up to date.');
    }
  } catch (error) {
    console.error('An error occurred during character synchronization:', error);
    process.exit(1);
  }
}

main();
