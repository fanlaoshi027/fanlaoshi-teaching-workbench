use std::{fs, path::Path};

fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = 0xffff_ffffu32;
    for &byte in bytes {
        crc ^= byte as u32;
        for _ in 0..8 {
            crc = if crc & 1 == 1 { (crc >> 1) ^ 0xedb8_8320 } else { crc >> 1 };
        }
    }
    !crc
}

fn adler32(bytes: &[u8]) -> u32 {
    let (mut a, mut b) = (1u32, 0u32);
    for &byte in bytes {
        a = (a + byte as u32) % 65_521;
        b = (b + a) % 65_521;
    }
    (b << 16) | a
}

fn chunk(out: &mut Vec<u8>, kind: &[u8; 4], data: &[u8]) {
    out.extend_from_slice(&(data.len() as u32).to_be_bytes());
    out.extend_from_slice(kind);
    out.extend_from_slice(data);
    let mut checksum = Vec::with_capacity(4 + data.len());
    checksum.extend_from_slice(kind);
    checksum.extend_from_slice(data);
    out.extend_from_slice(&crc32(&checksum).to_be_bytes());
}

fn png_rgba(width: u32, height: u32, pixels: &[u8]) -> Vec<u8> {
    let stride = width as usize * 4;
    let mut raw = Vec::with_capacity((stride + 1) * height as usize);
    for y in 0..height as usize {
        raw.push(0);
        raw.extend_from_slice(&pixels[y * stride..(y + 1) * stride]);
    }
    let mut zlib = vec![0x78, 0x01];
    let mut offset = 0usize;
    while offset < raw.len() {
        let count = (raw.len() - offset).min(65_535);
        let final_block = offset + count == raw.len();
        zlib.push(if final_block { 0x01 } else { 0x00 });
        let len = count as u16;
        zlib.extend_from_slice(&len.to_le_bytes());
        zlib.extend_from_slice(&(!len).to_le_bytes());
        zlib.extend_from_slice(&raw[offset..offset + count]);
        offset += count;
    }
    zlib.extend_from_slice(&adler32(&raw).to_be_bytes());

    let mut png = b"\x89PNG\r\n\x1a\n".to_vec();
    let mut ihdr = Vec::with_capacity(13);
    ihdr.extend_from_slice(&width.to_be_bytes());
    ihdr.extend_from_slice(&height.to_be_bytes());
    ihdr.extend_from_slice(&[8, 6, 0, 0, 0]);
    chunk(&mut png, b"IHDR", &ihdr);
    chunk(&mut png, b"IDAT", &zlib);
    chunk(&mut png, b"IEND", &[]);
    png
}

fn set_pixel(pixels: &mut [u8], width: usize, x: usize, y: usize, color: [u8; 4]) {
    let i = (y * width + x) * 4;
    pixels[i..i + 4].copy_from_slice(&color);
}

fn line(pixels: &mut [u8], width: usize, x1: i32, y1: i32, x2: i32, y2: i32, thickness: i32) {
    let dx = (x2 - x1).abs();
    let sx = if x1 < x2 { 1 } else { -1 };
    let dy = -(y2 - y1).abs();
    let sy = if y1 < y2 { 1 } else { -1 };
    let mut err = dx + dy;
    let (mut x, mut y) = (x1, y1);
    loop {
        for oy in -thickness..=thickness {
            for ox in -thickness..=thickness {
                let px = x + ox;
                let py = y + oy;
                if px >= 0 && py >= 0 && px < 512 && py < 512 {
                    set_pixel(pixels, width, px as usize, py as usize, [255, 255, 255, 255]);
                }
            }
        }
        if x == x2 && y == y2 { break; }
        let e2 = 2 * err;
        if e2 >= dy { err += dy; x += sx; }
        if e2 <= dx { err += dx; y += sy; }
    }
}

fn make_icon() -> Vec<u8> {
    let width = 512usize;
    let mut pixels = vec![0u8; width * width * 4];
    for y in 0..width {
        for x in 0..width {
            let inset = 12usize;
            let dx = if x < inset { inset - x } else if x >= width - inset { x - (width - inset - 1) } else { 0 };
            let dy = if y < inset { inset - y } else if y >= width - inset { y - (width - inset - 1) } else { 0 };
            let d = ((dx * dx + dy * dy) as f64).sqrt();
            let c = if d > 12.0 { [0, 0, 0, 0] } else { [37, 91, 190, 255] };
            set_pixel(&mut pixels, width, x, y, c);
        }
    }
    let t = 10;
    line(&mut pixels, width, 112, 142, 245, 168, t);
    line(&mut pixels, width, 245, 168, 245, 374, t);
    line(&mut pixels, width, 245, 374, 112, 340, t);
    line(&mut pixels, width, 112, 340, 112, 142, t);
    line(&mut pixels, width, 267, 168, 400, 142, t);
    line(&mut pixels, width, 400, 142, 400, 340, t);
    line(&mut pixels, width, 400, 340, 267, 374, t);
    line(&mut pixels, width, 267, 374, 267, 168, t);
    line(&mut pixels, width, 143, 215, 214, 229, 5);
    line(&mut pixels, width, 143, 260, 214, 274, 5);
    line(&mut pixels, width, 298, 229, 369, 215, 5);
    line(&mut pixels, width, 298, 274, 369, 260, 5);
    png_rgba(512, 512, &pixels)
}

fn main() {
    let icon_dir = Path::new("icons");
    fs::create_dir_all(icon_dir).expect("create icon directory");
    let png = make_icon();
    fs::write(icon_dir.join("icon.png"), &png).expect("write PNG icon");

    let mut ico = Vec::with_capacity(22 + png.len());
    ico.extend_from_slice(&[0, 0, 1, 0, 1, 0]);
    ico.extend_from_slice(&[0, 0, 0, 0, 1, 0, 32, 0]);
    ico.extend_from_slice(&(png.len() as u32).to_le_bytes());
    ico.extend_from_slice(&22u32.to_le_bytes());
    ico.extend_from_slice(&png);
    fs::write(icon_dir.join("icon.ico"), &ico).expect("write ICO icon");

    let mut icns = b"icns".to_vec();
    icns.extend_from_slice(&((png.len() + 16) as u32).to_be_bytes());
    icns.extend_from_slice(b"ic09");
    icns.extend_from_slice(&((png.len() + 8) as u32).to_be_bytes());
    icns.extend_from_slice(&png);
    fs::write(icon_dir.join("icon.icns"), &icns).expect("write ICNS icon");

    tauri_build::build()
}
