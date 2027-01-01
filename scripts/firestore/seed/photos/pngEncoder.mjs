import { crc32, deflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BYTES_PER_PIXEL = 3;
const BITS_PER_CHANNEL = 8;
const COLOR_TYPE_RGB = 2;
const FILTER_UP = 2;

const toChunk = (type, data) => {
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
};

const createHeader = (width, height) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([BITS_PER_CHANNEL, COLOR_TYPE_RGB], 8);
  return header;
};

const drawRow = (width, y, getPixelColor) => {
  const row = Buffer.alloc(width * BYTES_PER_PIXEL);
  Array.from({ length: width }).forEach((_, x) => {
    row.set(getPixelColor(x, y), x * BYTES_PER_PIXEL);
  });
  return row;
};

/** Stores a row as its difference from the row above, which keeps gradients tiny. */
const filterRow = (row, rowAbove) =>
  Buffer.concat([Buffer.from([FILTER_UP]), row.map((byte, index) => byte - rowAbove[index])]);

/** `getPixelColor(x, y)` returns [red, green, blue], each a whole number from 0 to 255. */
export const encodePng = ({ width, height, getPixelColor }) => {
  const rows = Array.from({ length: height }, (_, y) => drawRow(width, y, getPixelColor));
  const blankRow = Buffer.alloc(width * BYTES_PER_PIXEL);
  const filteredRows = rows.map((row, y) => filterRow(row, rows[y - 1] ?? blankRow));

  return Buffer.concat([
    PNG_SIGNATURE,
    toChunk('IHDR', createHeader(width, height)),
    toChunk('IDAT', deflateSync(Buffer.concat(filteredRows), { level: 9 })),
    toChunk('IEND', Buffer.alloc(0)),
  ]);
};
