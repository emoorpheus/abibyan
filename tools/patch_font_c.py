#!/usr/bin/env python3
"""Patch uppercase Cyrillic С (U+0421, gid=143) and Latin C (U+0043, gid=10)
inside assets/pix400.woff and assets/pix700.woff (WOFF 1.0, zlib-compressed
TrueType SFNT tables) so the right-side opening gap is wide and unmistakable
(preventing ЧЕПС from reading like ЧЕПО).

Zero external dependencies (Python stdlib only). Idempotent.
"""
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Target Y coordinates for the 4 right-arm inner tip vertices:
#   pts 9, 10: top-right hook bottom (raise to widen upper gap)
#   pts 15, 16: bottom-right hook top (lower to widen lower gap)
PATCHES = {
    'assets/pix400.woff': {
        10: {9: 445, 10: 445, 15: 175, 16: 175},   # gap: 80 -> 270 units
        143: {9: 445, 10: 445, 15: 175, 16: 175},
    },
    'assets/pix700.woff': {
        10: {9: 435, 10: 435, 15: 190, 16: 190},   # gap: 34 -> 245 units (7.2x wider)
        143: {9: 435, 10: 435, 15: 190, 16: 190},
    },
}


def sfnt_checksum(data: bytes) -> int:
    pad = (-len(data)) % 4
    if pad:
        data = data + b'\x00' * pad
    total = 0
    for (v,) in struct.iter_unpack('>I', data):
        total = (total + v) & 0xFFFFFFFF
    return total


def decode_simple_glyph(g: bytes):
    nc, xMin, yMin, xMax, yMax = struct.unpack('>hhhhh', g[:10])
    assert nc == 1, f'Expected single-contour glyph, got nc={nc}'
    ends = list(struct.unpack(f'>{nc}H', g[10:10 + nc * 2]))
    npts = ends[-1] + 1
    ilen = struct.unpack('>H', g[10 + nc * 2:12 + nc * 2])[0]
    instr = g[12 + nc * 2:12 + nc * 2 + ilen]
    p = 12 + nc * 2 + ilen
    flags = []
    while len(flags) < npts:
        f = g[p]
        p += 1
        flags.append(f)
        if f & 8:
            rep = g[p]
            p += 1
            flags.extend([f] * rep)
    xs = []
    x = 0
    for f in flags:
        if f & 2:
            dx = g[p]
            p += 1
            x += dx if (f & 16) else -dx
        elif not (f & 16):
            dx = struct.unpack('>h', g[p:p + 2])[0]
            p += 2
            x += dx
        xs.append(x)
    ys = []
    y = 0
    for f in flags:
        if f & 4:
            dy = g[p]
            p += 1
            y += dy if (f & 32) else -dy
        elif not (f & 32):
            dy = struct.unpack('>h', g[p:p + 2])[0]
            p += 2
            y += dy
        ys.append(y)
    return nc, ends, instr, flags, xs, ys


def encode_simple_glyph(nc, ends, instr, orig_flags, xs, ys) -> bytes:
    xMin, xMax = min(xs), max(xs)
    yMin, yMax = min(ys), max(ys)
    out = bytearray(struct.pack('>hhhhh', nc, xMin, yMin, xMax, yMax))
    out.extend(struct.pack(f'>{nc}H', *ends))
    out.extend(struct.pack('>H', len(instr)))
    out.extend(instr)

    flags = []
    x_data = bytearray()
    y_data = bytearray()
    px = py = 0
    for i in range(len(xs)):
        f = orig_flags[i] & 0xC1  # preserve ON_CURVE + OVERLAP_SIMPLE bits only
        dx = xs[i] - px
        dy = ys[i] - py
        px, py = xs[i], ys[i]
        if dx == 0:
            f |= 0x10
        elif -255 <= dx <= 255:
            f |= 0x02 | (0x10 if dx > 0 else 0)
            x_data.append(abs(dx))
        else:
            x_data.extend(struct.pack('>h', dx))
        if dy == 0:
            f |= 0x20
        elif -255 <= dy <= 255:
            f |= 0x04 | (0x20 if dy > 0 else 0)
            y_data.append(abs(dy))
        else:
            y_data.extend(struct.pack('>h', dy))
        flags.append(f)

    out.extend(bytes(flags))
    out.extend(x_data)
    out.extend(y_data)
    if len(out) % 2:
        out.append(0)
    return bytes(out)


def read_woff(path: Path):
    data = path.read_bytes()
    header = struct.unpack('>4sIIHHIHHIIIII', data[:44])
    sig, flavor, length, num_tables, reserved, total_sfnt, maj, minv, meta_off, meta_len, meta_orig, priv_off, priv_len = header
    assert sig == b'wOFF', f'Not a WOFF 1.0 file: {path}'
    assert meta_len == 0 and priv_len == 0, 'Unexpected WOFF metadata/private block'
    entries = []
    tables = {}
    off = 44
    for _ in range(num_tables):
        tag, toff, clen, ulen, csum = struct.unpack('>4sIIII', data[off:off + 20])
        off += 20
        raw = data[toff:toff + clen]
        dec = zlib.decompress(raw) if clen != ulen else raw
        assert len(dec) == ulen, f'Length mismatch for {tag}'
        assert sfnt_checksum(dec) == csum or tag == b'head', f'Checksum mismatch for {tag}'
        entries.append(tag)
        tables[tag] = dec
    return flavor, maj, minv, entries, tables


def write_woff(path: Path, flavor, maj, minv, entries, tables):
    # Recompute head.checkSumAdjustment from full SFNT layout
    head = bytearray(tables[b'head'])
    head[8:12] = b'\x00\x00\x00\x00'
    tables[b'head'] = bytes(head)

    sorted_tags = sorted(entries)
    num_tables = len(sorted_tags)
    sfnt_hdr_len = 12 + num_tables * 16
    sfnt_sum = 0
    # Approximate SFNT header fields cleanly for checkSumAdjustment
    selector = 0
    while (1 << (selector + 1)) <= num_tables:
        selector += 1
    search_range = (1 << selector) * 16
    range_shift = num_tables * 16 - search_range
    sfnt_hdr = bytearray(struct.pack('>IHHHH', flavor, num_tables, search_range, selector, range_shift))
    sfnt_off = sfnt_hdr_len
    for tag in sorted_tags:
        raw = tables[tag]
        cs = sfnt_checksum(raw)
        sfnt_hdr.extend(struct.pack('>4sIII', tag, cs, sfnt_off, len(raw)))
        sfnt_off += len(raw) + ((-len(raw)) % 4)
        sfnt_sum = (sfnt_sum + cs) & 0xFFFFFFFF
    sfnt_sum = (sfnt_sum + sfnt_checksum(bytes(sfnt_hdr))) & 0xFFFFFFFF
    adj = (0xB1B0AFBA - sfnt_sum) & 0xFFFFFFFF
    head = bytearray(tables[b'head'])
    struct.pack_into('>I', head, 8, adj)
    tables[b'head'] = bytes(head)

    # Assemble WOFF 1.0 binary preserving original table order
    dir_entries = []
    body = bytearray()
    cur_off = 44 + len(entries) * 20
    total_sfnt = sfnt_hdr_len
    for tag in entries:
        raw = tables[tag]
        ulen = len(raw)
        total_sfnt += ulen + ((-ulen) % 4)
        cs = sfnt_checksum(raw)
        comp = zlib.compress(raw, level=9)
        if len(comp) < ulen:
            blob = comp
            clen = len(comp)
        else:
            blob = raw
            clen = ulen
        dir_entries.append(struct.pack('>4sIIII', tag, cur_off, clen, ulen, cs))
        body.extend(blob)
        pad = (-len(blob)) % 4
        if pad:
            body.extend(b'\x00' * pad)
        cur_off += clen + pad

    total_len = 44 + len(entries) * 20 + len(body)
    woff_hdr = struct.pack('>4sIIHHIHHIIIII', b'wOFF', flavor, total_len, len(entries), 0, total_sfnt, maj, minv, 0, 0, 0, 0, 0)
    path.write_bytes(woff_hdr + b''.join(dir_entries) + bytes(body))


def patch_file(rel_path: str, gid_updates: dict):
    path = ROOT / rel_path
    flavor, maj, minv, entries, tables = read_woff(path)
    loca_fmt = struct.unpack('>h', tables[b'head'][50:52])[0]
    assert loca_fmt == 0, f'Unexpected loca_fmt={loca_fmt}'
    num_glyphs = struct.unpack('>H', tables[b'maxp'][4:6])[0]
    loca_raw = tables[b'loca']
    glyf_raw = tables[b'glyf']

    new_glyf = bytearray()
    new_offsets = []
    for gid in range(num_glyphs):
        o0 = struct.unpack('>H', loca_raw[gid * 2:gid * 2 + 2])[0] * 2
        o1 = struct.unpack('>H', loca_raw[gid * 2 + 2:gid * 2 + 4])[0] * 2
        g = glyf_raw[o0:o1]
        if gid in gid_updates and g:
            nc, ends, instr, flags, xs, ys = decode_simple_glyph(g)
            assert len(xs) == 20, f'Unexpected vertex count {len(xs)} for gid={gid}'
            for idx, new_y in gid_updates[gid].items():
                ys[idx] = new_y
            g = encode_simple_glyph(nc, ends, instr, flags, xs, ys)
            gap = ys[10] - ys[15]
            print(f'  {rel_path} gid={gid}: gap={gap} (topY={ys[10]}, botY={ys[15]})')
        new_offsets.append(len(new_glyf) // 2)
        new_glyf.extend(g)
        if len(new_glyf) % 2:
            new_glyf.append(0)
    new_offsets.append(len(new_glyf) // 2)

    tables[b'glyf'] = bytes(new_glyf)
    tables[b'loca'] = struct.pack(f'>{len(new_offsets)}H', *new_offsets)
    write_woff(path, flavor, maj, minv, entries, tables)

    # Re-read and verify integrity
    _, _, _, _, vtables = read_woff(path)
    for gid in gid_updates:
        o0 = struct.unpack('>H', vtables[b'loca'][gid * 2:gid * 2 + 2])[0] * 2
        o1 = struct.unpack('>H', vtables[b'loca'][gid * 2 + 2:gid * 2 + 4])[0] * 2
        nc, ends, instr, flags, xs, ys = decode_simple_glyph(vtables[b'glyf'][o0:o1])
        assert ys[9] == ys[10] == gid_updates[gid][9]
        assert ys[15] == ys[16] == gid_updates[gid][15]
    print(f'  verified {rel_path} ({path.stat().st_size} bytes)')


if __name__ == '__main__':
    for rel, upd in PATCHES.items():
        patch_file(rel, upd)
