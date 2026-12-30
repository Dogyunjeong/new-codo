/**
 * Makes every app icon and splash picture from assets/app-icon/mark.svg.
 *
 * To use other art, replace mark.svg (square, white on transparent) and run, in this folder:
 *   node scripts/makeAppIcons.mjs
 * Then make new iOS and Android builds. For another background color, also change
 * `backgroundColor` in app.json and `iconBackground` in android/app/src/main/res/values/colors.xml.
 */
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_FOLDER = join(dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES = 'assets/images';
const IOS_IMAGES = 'ios/mobileclient/Images.xcassets';
const ANDROID_RESOURCES = 'android/app/src/main/res';

/** The app's primary color */
const BACKGROUND_COLOR = '#111827';

const ANDROID_DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

/**
 * How each kind of picture is drawn. `tileSize` and `markSize` are parts of the picture's width,
 * `cornerRadius` is a part of the tile's width. Without a tile the picture is transparent.
 */
const LOOKS = {
  // iOS rounds the corners itself.
  fullIcon: { tileSize: 1, cornerRadius: 0, markSize: 1 },
  roundedIcon: { tileSize: 0.92, cornerRadius: 0.22, markSize: 0.92 },
  roundIcon: { tileSize: 0.92, cornerRadius: 0.5, markSize: 0.76 },
  // Android cuts any shape out of the middle, and always shows a circle of 66 of the 108 parts.
  adaptiveForeground: { tileSize: 0, cornerRadius: 0, markSize: 0.68 },
  splash: { tileSize: 0.64, cornerRadius: 0.22, markSize: 0.64 },
  // Android shows a circle of two thirds of its splash picture.
  androidSplash: { tileSize: 0.45, cornerRadius: 0.22, markSize: 0.45 },
};

const pictures = [
  { file: `${IMAGES}/icon.png`, size: 1024, look: LOOKS.fullIcon },
  { file: `${IMAGES}/adaptive-icon.png`, size: 1024, look: LOOKS.adaptiveForeground },
  { file: `${IMAGES}/favicon.png`, size: 48, look: LOOKS.roundedIcon },
  { file: `${IMAGES}/splash-icon.png`, size: 1024, look: LOOKS.splash },
  {
    file: `${IOS_IMAGES}/AppIcon.appiconset/App-Icon-1024x1024@1x.png`,
    size: 1024,
    look: LOOKS.fullIcon,
  },
  { file: `${IOS_IMAGES}/SplashScreenLogo.imageset/image.png`, size: 200, look: LOOKS.splash },
  { file: `${IOS_IMAGES}/SplashScreenLogo.imageset/image@2x.png`, size: 400, look: LOOKS.splash },
  { file: `${IOS_IMAGES}/SplashScreenLogo.imageset/image@3x.png`, size: 600, look: LOOKS.splash },
  ...Object.entries(ANDROID_DENSITIES).flatMap(([density, scale]) => {
    const mipmap = `${ANDROID_RESOURCES}/mipmap-${density}`;

    return [
      { file: `${mipmap}/ic_launcher.webp`, size: 48 * scale, look: LOOKS.roundedIcon },
      { file: `${mipmap}/ic_launcher_round.webp`, size: 48 * scale, look: LOOKS.roundIcon },
      {
        file: `${mipmap}/ic_launcher_foreground.webp`,
        size: 108 * scale,
        look: LOOKS.adaptiveForeground,
      },
      {
        file: `${ANDROID_RESOURCES}/drawable-${density}/splashscreen_logo.png`,
        size: 288 * scale,
        look: LOOKS.androidSplash,
      },
    ];
  }),
];

/** Runs in the browser, which can draw an SVG and write PNG and WebP. */
const drawPicture = async ({ markUrl, size, look, backgroundColor, imageType }) => {
  const mark = new Image();
  mark.src = markUrl;
  await mark.decode();

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const tileWidth = size * look.tileSize;
  const markWidth = size * look.markSize;

  context.fillStyle = backgroundColor;
  context.beginPath();
  context.roundRect(
    (size - tileWidth) / 2,
    (size - tileWidth) / 2,
    tileWidth,
    tileWidth,
    tileWidth * look.cornerRadius,
  );
  context.fill();
  context.drawImage(mark, (size - markWidth) / 2, (size - markWidth) / 2, markWidth, markWidth);

  return canvas.toDataURL(imageType, 1).split(',')[1];
};

const getImageType = (file) => {
  if (file.endsWith('.webp')) {
    return 'image/webp';
  }

  return 'image/png';
};

/** The App Store refuses an icon with a transparency channel, which only a screenshot leaves out. */
const removeTransparency = async (browser, picture, size) => {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<body style="margin: 0"><img style="display: block" src="data:image/png;base64,${picture}">`,
  );
  const opaquePicture = await page.screenshot();
  await page.close();

  return opaquePicture.toString('base64');
};

const mark = await readFile(join(APP_FOLDER, 'assets/app-icon/mark.svg'), 'base64');
const browser = await chromium.launch();
const page = await browser.newPage();

await Promise.all(
  pictures.map(async ({ file, size, look }) => {
    const picture = await page.evaluate(drawPicture, {
      markUrl: `data:image/svg+xml;base64,${mark}`,
      size,
      look,
      backgroundColor: BACKGROUND_COLOR,
      imageType: getImageType(file),
    });

    if (look === LOOKS.fullIcon) {
      await writeFile(
        join(APP_FOLDER, file),
        await removeTransparency(browser, picture, size),
        'base64',
      );
      return;
    }

    await writeFile(join(APP_FOLDER, file), picture, 'base64');
  }),
);

await browser.close();
console.log(`${pictures.length} pictures made`);
