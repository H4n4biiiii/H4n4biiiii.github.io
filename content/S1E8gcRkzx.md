# 1.old meta
## 1.1. Phase 1
Bài yêu cầu key 
![image](https://hackmd.io/_uploads/rknICsxeGl.png)
Hàm main khá đơn giản, hàm check sử dụng nhiều phép tính phức tạp , nhưng mục tiêu cuối là nhảy đến địa chỉ được tính trong rax.
![image](https://hackmd.io/_uploads/r1H2khgezl.png)
Đặt breakpoint tại cuối hàm rồi f8 xem nó nhảy ra đâu.
![image](https://hackmd.io/_uploads/SJAMlnlefe.png)
Sau khi jmp rax, ta đến hàm sau :
![image](https://hackmd.io/_uploads/HJoUZ3ggfe.png)
Hàm này có nhiệm vụ kết nối `pipe` với 1 tiến trình khác,nhận kết quả trả về từ tiến trình kia( bài này sử dụng api_resolve để gọi api (dựa trên kỹ thuật PEB Walking và API Hashing)). Nhưng chưa có phần khởi tạo hay tương tự , kiểm tra `initterm ` ta có hàm sau :
![image](https://hackmd.io/_uploads/ry6SUnxefl.png)
Cũng sử dụng kỹ thuật như hàm check , debug để xem nó làm gì.
Hàm này sẽ có nhiệm vụ tải 1 resource và giải mã nó, dùng `GetTempPathW` để thả 1 file `SecurityHealthService.exe`vào `C:\Users\Legion\AppData\Local\Temp`.
Ta sẽ đặt breakpoint để lấy file đó sau khi đã giải mã xong.
![image](https://hackmd.io/_uploads/H1PYqhelzg.png)
## 1.2.Phase 2
file sau khi được lấy ra:
![image](https://hackmd.io/_uploads/B11pq3leGg.png)
Chương trình cũng sẽ sử dụng `API_resolve` để gọi các hàm thực hiện kết nối `pipe`
![image](https://hackmd.io/_uploads/B1GGlSbgzg.png)
![image](https://hackmd.io/_uploads/ryQM1IWlfx.png)
Ở đây ta có hàm check , nếu đúng trả về 1 rồi gửi cho tiến trình kia để in ra `correct` .
![image](https://hackmd.io/_uploads/Bk0_y8WxGg.png)
Input cần len = 40 , qua `sub_7FF7D5355ED0` cuối cùng so sánh với `byte_7FF7D5379100`
![image](https://hackmd.io/_uploads/BydFzuZlzg.png)
Hàm này sẽ set-up giá trị các thanh ghi rồi gây ra các loại ngoại lệ khác nhau.
Kiểm tra `initterm` của chương trình ta thấy nó có đăng kí 1 ngoại lệ 
![image](https://hackmd.io/_uploads/B1kmV_WxMl.png)
Nơi xử lí ngoại lệ của nó sẽ là `sub_7FF7D5353110`.
![image](https://hackmd.io/_uploads/SJW8Ed-xMx.png)
![image](https://hackmd.io/_uploads/SyAPr_bxfx.png)
Vậy hàm này sẽ xử lí ngoại lệ như 1 VM .
Do ida không nhận diện được đây là handler, ta sẽ ép kiểu lại cho nó , bấm phím Y nhập `LONG __stdcall ExceptionHandler(struct _EXCEPTION_POINTERS *ep);`
![image](https://hackmd.io/_uploads/B1Wh5O-lfl.png)
![image](https://hackmd.io/_uploads/SJ_35OZlMl.png)
Các TH ngoại lệ:
`0xC0000005` : Thanh ghi Rbx được dùng làm Sub-opcode, tùy giá trị rbx ta có : 
- case  0: ` reg_vm[Rcx] = Rdx` : gán gtri vào reg vm
- case 3 : `reg_vm[Rcx] = map[reg[Rcx]];`: Tra cứu giá trị từ mảng map
- case 4: `input[Rdx] = reg_vm[Rcx]`:   Ghi giá trị từ thanh ghi ảo vào mảng input.
- case 5: `reg_vm[Rcx] = input[Rdx];` Đọc giá trị từ mảng input vào thanh ghi ảo.

`0xC0000096`: `reg[Rcx] ^= reg[Rdx]` :  XOR
`0xC000001D` :  `reg[Rcx] = rol8(reg[Rcx],Rdx)`: rol 8-bit.
`0x80000003`:  bỏ qua 2 byte rồi chạy tiếp , để tạm là nop.
`0xC0000094` : `reg[Rcx] = ror8(reg[Rcx], Rdx)` : ror 8 bit. 
Kết hợp với hàm check ta có :
![image](https://hackmd.io/_uploads/Hy2u4Yblze.png)
Gán giá trị đầu tiên của input vào `reg[1] = input[0]`.
![image](https://hackmd.io/_uploads/SyzcHFWeGl.png)
Set key vào `reg[0] =  4Bh`
![image](https://hackmd.io/_uploads/SkORBYZgMg.png)
`reg[1] = ror8(reg[1], 3)` : input bị quay phải 3 bit
![image](https://hackmd.io/_uploads/H1DZZLmlze.png)
`reg[1] = map[reg[1]]` : lấy giá trị của reg[1] làm index cho map.
![image](https://hackmd.io/_uploads/HJsuItWgGl.png)
Tiếp theo `reg[1] ^= reg[0]` : Xor reg[1] với key 
Cuối cùng là `reg[1] = rol8(reg[1], 3)`: phép biến đổi cuối  xoay trái 3 bit.
Ta có thể viết lại như sau :
```
x = input[0];
key = 0x4B
x = ror8(x, 3);
x = map[x];
x = x ^ key;
x = rol8(x, 3);
```
Nó sẽ lặp với pattern tương tự với nhiều key khác nhau .
![image](https://hackmd.io/_uploads/B1gvFtbefl.png)
Cuối cùng chép lại vào input và chuyển đến byte tiếp theo.
Script:
```python=
import idaapi
import ida_bytes

BASE = idaapi.get_imagebase()

VM_START    = BASE + 0x5ED0
VM_STOP     = BASE + 0x1E000

SBOX_ADDR   = BASE + 0x29000
TARGET_ADDR = BASE + 0x29100

INPUT_LEN = 40


# ============================================================
# Basic byte helpers
# ============================================================

def getb(ea):
    return ida_bytes.get_byte(ea)


def getbs(ea, n):
    data = ida_bytes.get_bytes(ea, n)
    if data is None:
        return b""
    return data


def u32(ea):
    data = getbs(ea, 4)
    if len(data) != 4:
        return 0
    return int.from_bytes(data, "little")


def read_bytes(ea, size):
    data = ida_bytes.get_bytes(ea, size)
    if data is None:
        raise RuntimeError(f"cannot read bytes at {ea:#x}")
    return data


def rol8(x, n):
    n &= 7
    return ((x << n) | (x >> (8 - n))) & 0xff


def ror8(x, n):
    n &= 7
    return ((x >> n) | (x << (8 - n))) & 0xff


# ============================================================
# Raw VM parser
# ============================================================

def parse_vm_ops_raw(start, stop):
    ops = []

    ebx = None
    ecx = None
    edx = None

    ea = start

    while ea < stop:
        cur = getbs(ea, 16)

        # ----------------------------------------------------
        # xor ebx, ebx
        #
        # 31 DB = xor r/m32, r32
        # 33 DB = xor r32, r/m32
        # ----------------------------------------------------
        if cur.startswith(b"\x31\xdb") or cur.startswith(b"\x33\xdb"):
            ebx = 0
            ea += 2
            continue

        if cur.startswith(b"\x48\x31\xdb") or cur.startswith(b"\x48\x33\xdb"):
            ebx = 0
            ea += 3
            continue

        # ----------------------------------------------------
        # xor ecx, ecx
        # ----------------------------------------------------
        if cur.startswith(b"\x31\xc9") or cur.startswith(b"\x33\xc9"):
            ecx = 0
            ea += 2
            continue

        if cur.startswith(b"\x48\x31\xc9") or cur.startswith(b"\x48\x33\xc9"):
            ecx = 0
            ea += 3
            continue

        # ----------------------------------------------------
        # xor edx, edx
        # ----------------------------------------------------
        if cur.startswith(b"\x31\xd2") or cur.startswith(b"\x33\xd2"):
            edx = 0
            ea += 2
            continue

        if cur.startswith(b"\x48\x31\xd2") or cur.startswith(b"\x48\x33\xd2"):
            edx = 0
            ea += 3
            continue

        # ----------------------------------------------------
        # mov ebx, imm32
        # BB xx xx xx xx
        # ----------------------------------------------------
        if cur.startswith(b"\xbb"):
            ebx = u32(ea + 1) & 0xff
            ea += 5
            continue

        # ----------------------------------------------------
        # mov ecx, imm32
        # B9 xx xx xx xx
        # ----------------------------------------------------
        if cur.startswith(b"\xb9"):
            ecx = u32(ea + 1) & 0xff
            ea += 5
            continue

        # ----------------------------------------------------
        # mov edx, imm32
        # BA xx xx xx xx
        # ----------------------------------------------------
        if cur.startswith(b"\xba"):
            edx = u32(ea + 1) & 0xff
            ea += 5
            continue

        # ----------------------------------------------------
        # Access Violation instruction:
        #
        # mov qword ptr [rax], 2Ah
        # 48 C7 00 2A 00 00 00
        #
        # Handler:
        #   EBX = subop
        #   ECX = reg index
        #   EDX = operand
        #
        # subop 0: reg[ECX] = EDX
        # subop 3: reg[ECX] = sbox[reg[ECX]]
        # subop 4: input[EDX] = reg[ECX]
        # subop 5: reg[ECX] = input[EDX]
        # ----------------------------------------------------
        if cur.startswith(b"\x48\xc7\x00\x2a\x00\x00\x00"):
            subop = ebx
            r = ecx
            a = 0 if edx is None else edx

            if subop == 0:
                ops.append(("imm", r, a, ea))

            elif subop == 3:
                ops.append(("sbox", r, ea))

            elif subop == 4:
                ops.append(("st", a, r, ea))

            elif subop == 5:
                ops.append(("ld", r, a, ea))

            else:
                print(f"[!] unknown AV subop={subop} at {ea:#x}")

            ea += 7
            continue

        # ----------------------------------------------------
        # Divide by zero:
        #
        # div rbx
        # 48 F7 F3
        #
        # Handler:
        #   reg[ECX] = ror8(reg[ECX], EDX)
        # ----------------------------------------------------
        if cur.startswith(b"\x48\xf7\xf3"):
            ops.append(("ror", ecx, edx, ea))
            ea += 3
            continue

        # ----------------------------------------------------
        # Illegal instruction:
        #
        # ud2
        # 0F 0B
        #
        # Handler:
        #   reg[ECX] = rol8(reg[ECX], EDX)
        # ----------------------------------------------------
        if cur.startswith(b"\x0f\x0b"):
            ops.append(("rol", ecx, edx, ea))
            ea += 2
            continue

        # ----------------------------------------------------
        # Privileged instruction:
        #
        # mov rax, cr0
        # 0F 20 C0
        #
        # Handler:
        #   reg[ECX] ^= reg[EDX]
        # ----------------------------------------------------
        if cur.startswith(b"\x0f\x20\xc0"):
            ops.append(("xor", ecx, edx, ea))
            ea += 3
            continue

        ea += 1

    return ops


# ============================================================
# Split ops into 40 byte segments
# ============================================================

def split_segments(ops):
    segments = {}

    cur = None
    cur_idx = None

    for op in ops:
        if op[0] == "ld":
            r, idx = op[1], op[2]

            if 0 <= idx < INPUT_LEN:
                cur = [op]
                cur_idx = idx
            else:
                if cur is not None:
                    cur.append(op)

        elif cur is not None:
            cur.append(op)

            if op[0] == "st":
                idx, r = op[1], op[2]

                if idx == cur_idx:
                    segments[cur_idx] = cur
                    cur = None
                    cur_idx = None

    return segments


# ============================================================
# VM emulator
# ============================================================

def run_ops(inp, ops, sbox):
    reg = [0] * 256
    buf = [0] * 256

    for i, x in enumerate(inp):
        buf[i] = x & 0xff

    for op in ops:
        kind = op[0]

        if kind == "imm":
            _, r, a, ea = op
            reg[r & 0xff] = a & 0xff

        elif kind == "sbox":
            _, r, ea = op
            r &= 0xff
            reg[r] = sbox[reg[r] & 0xff]

        elif kind == "ld":
            _, r, idx, ea = op
            reg[r & 0xff] = buf[idx & 0xff] & 0xff

        elif kind == "st":
            _, idx, r, ea = op
            buf[idx & 0xff] = reg[r & 0xff] & 0xff

        elif kind == "xor":
            _, r1, r2, ea = op
            r1 &= 0xff
            r2 &= 0xff
            reg[r1] = (reg[r1] ^ reg[r2]) & 0xff

        elif kind == "rol":
            _, r, n, ea = op
            r &= 0xff
            reg[r] = rol8(reg[r], n)

        elif kind == "ror":
            _, r, n, ea = op
            r &= 0xff
            reg[r] = ror8(reg[r], n)

        else:
            raise RuntimeError(f"unknown op: {op}")

    return bytes(buf[:INPUT_LEN])


def run_segment(seg, c, sbox):
    reg = [0] * 256
    buf = [0] * 256

    first_idx = None

    for op in seg:
        if op[0] == "ld":
            first_idx = op[2] & 0xff
            break

    if first_idx is None:
        raise RuntimeError("segment has no ld")

    buf[first_idx] = c & 0xff

    for op in seg:
        kind = op[0]

        if kind == "imm":
            _, r, a, ea = op
            reg[r & 0xff] = a & 0xff

        elif kind == "sbox":
            _, r, ea = op
            r &= 0xff
            reg[r] = sbox[reg[r] & 0xff]

        elif kind == "ld":
            _, r, idx, ea = op
            reg[r & 0xff] = buf[idx & 0xff] & 0xff

        elif kind == "st":
            _, idx, r, ea = op
            buf[idx & 0xff] = reg[r & 0xff] & 0xff

        elif kind == "xor":
            _, r1, r2, ea = op
            r1 &= 0xff
            r2 &= 0xff
            reg[r1] = (reg[r1] ^ reg[r2]) & 0xff

        elif kind == "rol":
            _, r, n, ea = op
            r &= 0xff
            reg[r] = rol8(reg[r], n)

        elif kind == "ror":
            _, r, n, ea = op
            r &= 0xff
            reg[r] = ror8(reg[r], n)

        else:
            raise RuntimeError(f"unknown op: {op}")

    return buf[first_idx] & 0xff


# ============================================================
# Main solve
# ============================================================

def main():
    print(f"[+] imagebase   = {BASE:#x}")
    print(f"[+] VM_START    = {VM_START:#x}")
    print(f"[+] VM_STOP     = {VM_STOP:#x}")
    print(f"[+] SBOX_ADDR   = {SBOX_ADDR:#x}")
    print(f"[+] TARGET_ADDR = {TARGET_ADDR:#x}")

    sbox = read_bytes(SBOX_ADDR, 256)
    target = read_bytes(TARGET_ADDR, INPUT_LEN)

    print("[+] target =", target.hex())

    ops_all = parse_vm_ops_raw(VM_START, VM_STOP)

    print(f"[+] parsed ops before cut = {len(ops_all)}")

    # Cắt đúng tại store input[39]
    cut = None

    for i, op in enumerate(ops_all):
        if op[0] == "st" and op[1] == INPUT_LEN - 1:
            cut = i + 1
            break

    if cut is None:
        print("[!] cannot find store input[39]")
        return

    ops = ops_all[:cut]

    print(f"[+] parsed ops after cut  = {len(ops)}")

    segments = split_segments(ops)

    print(f"[+] segments = {len(segments)}")

    missing = [i for i in range(INPUT_LEN) if i not in segments]

    if missing:
        print("[!] missing segments:", missing)
        return

    print("\n[+] solving...")

    flag = []

    for i in range(INPUT_LEN):
        seg = segments[i]
        want = target[i]

        hits = []

        for c in range(256):
            out = run_segment(seg, c, sbox)

            if out == want:
                hits.append(c)

        if not hits:
            print(f"[!] cannot solve byte {i}")
            return

        if len(hits) != 1:
            print(f"[!] byte[{i}] has multiple hits:", hits)

        found = hits[0]
        flag.append(found)

        ch = chr(found) if 32 <= found <= 126 else "."
        print(f"[+] byte[{i:02d}] = {found:02x} {ch!r}")

    flag = bytes(flag)

    print("\n[+] SOLVED INPUT:")
    print(flag.decode(errors="replace"))

    print("\n[+] raw:")
    print(flag)

    verify = run_ops(flag, ops, sbox)

    print("\n[+] verify output:")
    print(verify.hex())

    print("\n[+] target:")
    print(target.hex())

    print("\n[+] verify =", verify == target)


main()
```
flag: `VMC0d3_1s_ul71m473_b19_br41n_ch4ll3n93!!`
# 2. voided
Bài cho file `Kassadin.exe`, chạy thì không hiện gì , kiểm tra hàm main.
![image](https://hackmd.io/_uploads/H1ov0KZlzl.png)
Chương trình sẽ cấp phát vùng nhớ có kích thước `0x1125000` sau đó copy payload từ `unk_7FF6D244A0C0`, cấp quyền rwe tại đó, rồi đăng kí VEH, gọi `CreateThread` để tạo 1 luồng mới .Sau đó, tiến trình chính gọi `WaitForSingleObject` với cờ 0xFFFFFFFF (INFINITE) để tạm dừng vô thời hạn.
Ta xem hàm `handler`:
![image](https://hackmd.io/_uploads/BkHEc9Wgzl.png)
Đầu tiên nó kiểm tra xem mã lỗi có là `0x80000003` không.
![image](https://hackmd.io/_uploads/rkuBo5ZxGe.png)
Tiêp theo , chương trình sẽ xóa các đoạn đã decrypted trước đó = 0xCC .
ta có `Src` sẽ là 1 list lưu các block.
Mỗi 1 vòng , nó lấy `Src[v8]`, trong đó:
```
LODWORD(Src[v8])): offset của block
HIDWORD(Src[v8]) : size của block
```
rồi ghi lại bằng `0xCC`.
Đến đây ta có 2 cách 1 là patch cái ghi đè 0xCC này đi , 2 là dựng lại cái hanler , mình sẽ trình bày cả 2 cách 
## 2.1. Cách 1 : dựng handler
![image](https://hackmd.io/_uploads/BJsEC9WeMl.png)
Tiếp đó, chương trình sẽ lấy `rip` trừ đi `lpStartAddress` rồi tính offset  của block cần decrypt trong payload.
Biến `v11(bucket)` : thực hiện thuật toán hash của `offset` để tìm `bucket` trong `hash table` vì handler cần biết tại offset nào thì nó sẽ tương ứng với encrypt bytes đấy.
Trong đó 
```
qword_14113F7D8 = địa chỉ mảng bucket
n7 = mask, bài này là 7
hash(offset)    = giá trị hash của offset
```
Kết quả của hàm hash trên sẽ được and với mask 7 để lấy index , sau đó nhân với 16(kích thước 1 bucket) + với `qword_14113F7D8` để để xác định vị trí bộ nhớ của bucket. 
![image](https://hackmd.io/_uploads/BJtFVhWgfg.png)
Tiếp theo nó duyệt các node trong  dslk trong bucket để tìm offset.
Nó lấy node đầu tiên, gán vào `v12` , so sánh với `NULL(có thể hiểu như vậy)` , nếu bằng `NULL` thì `v12` = 0, nghĩa là không tìm thấy block decrypt ứng với offset hiện tại.
Tiếp đến ` offset != *(_DWORD *)(v12 + 16) ) ` : đọc 4 bytes tại `+16` của `v12` để lấy offset, rồi so sánh với offset của `Rip- lpStartAddress` nếu bằng thì nhảy đến `label_6` , không thì `v12 = *(_QWORD *)(v12 + 8); ` ( kiểu node = node->next) :chuyển đến node tiếp theo.
![image](https://hackmd.io/_uploads/BJ5r9hbeze.png)
Đoạn này sẽ kiểm tra node vừa tìm được nếu = NULL thì ngắt chương trình.
Đây sẽ là phần decrypt các block.
![image](https://hackmd.io/_uploads/ryOf6n-eGx.png)
Từ cách con trỏ truy cập , ta có thể suy ra 
```
node + 24 = enc_begin
node + 32 = enc_end
```
=> size : số bytes cần decrypt tại offset hiện tại .
Vòng lặp xử lí:
```cpp=
do
    {
      ++v6;
      bucket = *(unsigned __int8 *)(*(_QWORD *)(v12_2 + 24) + v6 - 1);  // truy cập enc_byte
      LOBYTE(bucket) = *(_BYTE *)(v6 + qword_7FF6DC7BF790 - 1) ^ bucket;
      *((_BYTE *)Rip + v6 - 1) = bucket;  // ghi lại vào rip
      --n2_1;
    }
    while ( n2_1 );
    Src = Src_0;
```
Có:
- `v12_2 + 24` sẽ là `enc_begin`.
- key là `qword_7FF6DC7BF790`
- `n2_1`  = size.

Cuối cùng ghi bytes đã decrypt vào RIP rồi chạy nó luôn.
Sau khi vòng lặp kết thúc, vùng code tại RIP không còn là 0xCC nữa mà đã trở thành instruction thật.
![image](https://hackmd.io/_uploads/BJ0m16bxMe.png)
Tiếp đến kiểm tra xem nếu block vừa decrypt size = 2 hoặc `word_14113F0C0`, thì nó sẽ không lưu block này vào list Src.
![image](https://hackmd.io/_uploads/BJ9Axpbeze.png)
Rồi lưu offset và size vào `v18` và push giá trị này vào `Src` nếu hết chỗ thì gọi  `sub_7FF6DB696210` để mở rộng bộ nhớ.
Để tổng kết theo mình hiểu bài này sẽ là : Payload có nhiều đoạn `0xCC` rải rác, khi gặp lệnh này chương trình gây `exception` , rồi lấy rip hiện tại , tính `offset` từ `Rip - lpStartAddress` , rồi `hash(offset)` => ra được `bucket` số nào đấy ,đến chỗ `bucket` ( có 8 bocket) , mỗi `bucket` là  1 danh sách node chứa nhiều thông tin bao gồm `offset`, các `enc_byte`, `size` (v.v), rồi duyệt tìm `offset` trong các `node` trong trường `bucket` nếu bằng với `offset `của lệnh `Rip - lpStartAddress` thì giải mã `enc_byte` với key , ghi đè lên vùng nhớ mà RIP trỏ đến, lưu lại thông tin về `block (offset + size)`  để sau đó patch lại `0xCC`.
Script lấy file:
```python=
# dump_voided_veh_payload_ida.py
# IDAPython script for the Voided/Kassadin VEH unpacker.
#
# Usage:
#   1. Open the ORIGINAL Kassadin.exe in IDA.
#   2. Start debugging.
#   3. Run until AFTER sub_...15A0(argc,argv,envp) returns.
#      This is before/around VirtualAlloc in main. At this point the VEH hash table
#      and XOR key have been initialized.
#   4. File -> Script file... -> select this script.
#
# Output:
#   C:\Users\Public\voided_payload_unpacked_mem.exe
#
# Notes:
#   - This script statically walks the runtime hash table built by sub_...15A0.
#   - It decrypts every registered block and patches it into a copy of the embedded
#     payload at RVA 0.
#   - It also changes PE section PointerToRawData to VirtualAddress so IDA can open
#     the dumped memory-image more easily.

import os
import struct

import idaapi
import ida_bytes
import ida_dbg
import ida_kernwin


# ====== Known RVAs for this sample ======
# From the original file:
#   .data: imagebase + 0x1A0C0 = embedded payload source
#   qword imagebase + 0x113F790 = XOR key pointer
#   qword imagebase + 0x113F7C8 = sentinel/end node pointer
#   qword imagebase + 0x113F7D8 = bucket table pointer
#   qword imagebase + 0x113F7F0 = bucket mask, expected 7
PAYLOAD_SRC_RVA         = 0x1A0C0
PAYLOAD_SIZE            = 0x1125000

XOR_KEY_PTR_GLOBAL_RVA  = 0x113F790
SENTINEL_GLOBAL_RVA     = 0x113F7C8
BUCKET_TABLE_GLOBAL_RVA = 0x113F7D8
BUCKET_MASK_GLOBAL_RVA  = 0x113F7F0

OUT_PATH = r"C:\Users\Public\voided_payload_unpacked_mem.exe"


def msg(s):
    print(s)
    ida_kernwin.msg(s + "\n")


def read_dbg(ea, size):
    """Read debug memory first, fall back to IDB bytes."""
    try:
        b = ida_dbg.read_memory(ea, size)
        if b is not None and len(b) == size:
            return bytes(b)
    except Exception:
        pass

    b = ida_bytes.get_bytes(ea, size)
    if b is None or len(b) != size:
        raise RuntimeError("cannot read memory at 0x%x size 0x%x" % (ea, size))
    return bytes(b)


def read_u32(ea):
    return struct.unpack("<I", read_dbg(ea, 4))[0]


def read_u64(ea):
    return struct.unpack("<Q", read_dbg(ea, 8))[0]


def write_u32_to_buf(buf, off, val):
    buf[off:off+4] = struct.pack("<I", val & 0xffffffff)


def looks_valid_node(node, sentinel):
    if node == 0 or node == sentinel:
        return False
    try:
        off = read_u32(node + 0x10)
        enc_begin = read_u64(node + 0x18)
        enc_end = read_u64(node + 0x20)
        size = enc_end - enc_begin
        if off >= PAYLOAD_SIZE:
            return False
        if size <= 0 or size > 0x10000:
            return False
        if off + size > PAYLOAD_SIZE:
            return False
        return True
    except Exception:
        return False


def fix_pe_memory_image_for_ida(buf):
    """
    The embedded payload is closer to a memory image than a disk PE.
    Patch section PointerToRawData = VirtualAddress so tools read section bytes
    from the location where they exist in this dump.
    """
    if buf[:2] != b"MZ":
        msg("[!] MZ not present at output[0:2], skip PE raw pointer fix")
        return

    e_lfanew = struct.unpack("<I", buf[0x3c:0x40])[0]
    if e_lfanew + 0x108 > len(buf) or buf[e_lfanew:e_lfanew+4] != b"PE\0\0":
        msg("[!] PE header not found, skip PE raw pointer fix")
        return

    num_sections = struct.unpack("<H", buf[e_lfanew+6:e_lfanew+8])[0]
    opt_size = struct.unpack("<H", buf[e_lfanew+20:e_lfanew+22])[0]
    sec_off = e_lfanew + 24 + opt_size

    msg("[+] PE sections: %d" % num_sections)

    for i in range(num_sections):
        sh = sec_off + i * 40
        if sh + 40 > len(buf):
            break

        name = bytes(buf[sh:sh+8]).split(b"\x00")[0].decode("ascii", "ignore")
        virtual_size = struct.unpack("<I", buf[sh+8:sh+12])[0]
        virtual_addr = struct.unpack("<I", buf[sh+12:sh+16])[0]
        raw_size = struct.unpack("<I", buf[sh+16:sh+20])[0]
        raw_ptr = struct.unpack("<I", buf[sh+20:sh+24])[0]

        write_u32_to_buf(buf, sh + 20, virtual_addr)

        msg("    %-8s VA=0x%06x VSZ=0x%06x oldRaw=0x%06x rawSize=0x%06x -> newRaw=0x%06x"
            % (name, virtual_addr, virtual_size, raw_ptr, raw_size, virtual_addr))


def main():
    imagebase = idaapi.get_imagebase()
    msg("[+] imagebase = 0x%x" % imagebase)

    payload_src = imagebase + PAYLOAD_SRC_RVA
    xor_key_ptr_global = imagebase + XOR_KEY_PTR_GLOBAL_RVA
    sentinel_global = imagebase + SENTINEL_GLOBAL_RVA
    bucket_table_global = imagebase + BUCKET_TABLE_GLOBAL_RVA
    bucket_mask_global = imagebase + BUCKET_MASK_GLOBAL_RVA

    msg("[+] payload_src           = 0x%x" % payload_src)
    msg("[+] xor_key_ptr_global    = 0x%x" % xor_key_ptr_global)
    msg("[+] sentinel_global       = 0x%x" % sentinel_global)
    msg("[+] bucket_table_global   = 0x%x" % bucket_table_global)
    msg("[+] bucket_mask_global    = 0x%x" % bucket_mask_global)

    xor_key_ptr = read_u64(xor_key_ptr_global)
    sentinel = read_u64(sentinel_global)
    bucket_table = read_u64(bucket_table_global)
    mask = read_u64(bucket_mask_global)

    msg("[+] xor_key_ptr  = 0x%x" % xor_key_ptr)
    msg("[+] sentinel     = 0x%x" % sentinel)
    msg("[+] bucket_table = 0x%x" % bucket_table)
    msg("[+] mask         = 0x%x" % mask)

    if xor_key_ptr == 0 or bucket_table == 0:
        raise RuntimeError("globals not initialized. Run until after sub_...15A0 returns, then run script again.")

    if mask > 0x10000:
        raise RuntimeError("bucket mask looks wrong: 0x%x" % mask)

    msg("[+] reading embedded payload, size=0x%x ..." % PAYLOAD_SIZE)
    payload = bytearray(read_dbg(payload_src, PAYLOAD_SIZE))

    patched = 0
    patched_bytes = 0
    visited = set()

    bucket_count = mask + 1
    msg("[+] walking %d buckets ..." % bucket_count)

    for bi in range(bucket_count):
        bucket = bucket_table + 0x10 * bi
        bucket_end = read_u64(bucket + 0x00)
        node = read_u64(bucket + 0x08)

        local_count = 0
        while node and node != sentinel and node not in visited:
            visited.add(node)

            if not looks_valid_node(node, sentinel):
                break

            off = read_u32(node + 0x10)
            enc_begin = read_u64(node + 0x18)
            enc_end = read_u64(node + 0x20)
            size = enc_end - enc_begin

            enc = read_dbg(enc_begin, size)
            key = read_dbg(xor_key_ptr, size)

            dec = bytes([enc[i] ^ key[i] for i in range(size)])
            payload[off:off+size] = dec

            patched += 1
            patched_bytes += size
            local_count += 1

            msg("[+] bucket=%02d node=0x%x off=0x%06x size=0x%x first=%s"
                % (bi, node, off, size, dec[:8].hex()))

            if node == bucket_end:
                break

            node = read_u64(node + 0x08)

            if local_count > 100000:
                msg("[!] too many nodes in bucket %d, abort bucket" % bi)
                break

    msg("[+] patched ranges = %d" % patched)
    msg("[+] patched bytes  = %d" % patched_bytes)

    fix_pe_memory_image_for_ida(payload)

    out_path = OUT_PATH
    with open(out_path, "wb") as f:
        f.write(payload)

    msg("[+] wrote %s" % out_path)
    msg("[+] done")


if __name__ == "__main__":
    main()

```

Kết quả được 1 file pe.
Chương trình sẽ lấy command-line bằng CommandLineToArgvW, cái này sẽ là key để giải mã các resource trong chương trình.
![image](https://hackmd.io/_uploads/BJMmv0-xfe.png)
Nếu chạy không tham số, chương trình sẽ tạo 2 luồng.
![image](https://hackmd.io/_uploads/Hy38dRbxfe.png)
1 luồng check các debugger
![image](https://hackmd.io/_uploads/SyL_uAbeGx.png)
`sub_7FF7889919D0`: check môi trường bằng Media Foundation, cụ thể là kiểm tra máy có hardware video encoder MFT( anti-sandbox / anti-VM check.):
![image](https://hackmd.io/_uploads/SkNBKRbgMe.png)
Còn ` sub_7FF7889917A0` sẽ gọi `RegisterApplicationRestart`, hàm này cho phép chương trình tự động khởi động lại với cmdline là `api-ms-win-core-debug-l1-1-1.dll` => Đây chính là key.
![image](https://hackmd.io/_uploads/HkJcOC-efe.png)
Cuối cùng giải mã resource với rc4, aes bằng key là `api-ms-win-core-debug-l1-1-1.dll`
![image](https://hackmd.io/_uploads/S1Dx9RWlzg.png)
Giải mã ra ta có flag
![image](https://hackmd.io/_uploads/Hki_5Abxzl.png)
flag : `KCSC{VexZer0_Mul71sT4g3s_m4lW4r3_D3pL0y_RMMT0ol}`
## 2.2. Cách 2:  Xóa memmove và debug
Với cách này thì ta sẽ nop cái memmove trong handler đi, đặt breakpoint  , theo dõi `lpStartAddress` ( chỗ bắt đầu payload) là được
![Screenshot 2026-05-30 212852](https://hackmd.io/_uploads/HJQSN_ugMg.png)
 ![image](https://hackmd.io/_uploads/ryXWgOOeGg.png)
Vì bài này nó sẽ decrypt các đoạn của file payload này rồi chạy luôn nên không ko thể để nó chạy hết xong dump file ra rồi ptich mà cần debug rồi make code từng dòng.
![image](https://hackmd.io/_uploads/Syy77_dgGl.png)
Thảo nào dump file dùng cách 1 thì có anti-debug, mà giải theo cách đấy thì không cần anti-debug khi có thể giải tĩnh.
=> Còn lại chỉ việc debug , gặp anti-debug thì patch nop thôi , logic mã hóa thì như trên rùi .
# 3.nono
## 3.1. nono.dll
Bài cho các file sau : 
![image](https://hackmd.io/_uploads/B1Yjn0ZgMg.png)
Các file quan trọng:
![image](https://hackmd.io/_uploads/ByRZeJfgMl.png)
![image](https://hackmd.io/_uploads/HywflkMeze.png)
Chạy thử : 
![image](https://hackmd.io/_uploads/ByX63AZezl.png)
1 trò nonogram có kích thước 37x37.
Bình thường trò `nonogram` sẽ phải có các số trên các ô vuông để vẽ hình , tuy nhiên bài này không có.

Cách `nono.dll` tạo map:
![image](https://hackmd.io/_uploads/Sk41Pl7ezg.png)
Hàm naỳ gọi `GetRegionClues()` để lấy clues
![image](https://hackmd.io/_uploads/Hk97ueXlGg.png)
![image](https://hackmd.io/_uploads/H1D0_xmlMg.png)
Lưới nanogram có 4 khu vực abcd, ValueTuple sẽ chứa `item và item2` đây là gợi ý cho hàng ngang và hàng dọc có giá trị lần lượt là 20 và 20 => có tổng 4 * 20 * 20 =  1600 clues.
Các map ở đây sẽ đè lên nhau do map chỉ có kích thước 37x37.
Chơi thử theo map thì thấy nó ra flag fake.
## 3.2 Nono.exe
Cái ta cần quan tâm là file `Nono.exe` , nó có section lạ `nono` có quyền RWX.
![image](https://hackmd.io/_uploads/BJmspxflGe.png)
Vậy chương trình sẽ `sub_7FF6B0189000` rồi mới vào hàm main.
Bài này sẽ  control-flow obfuscation bằng Push-Ret Obfuscation., thay vì `jmp reg` như bài old meta, nó sẽ làm 
```
save register / flags
tính toán địa chỉ 
đặt target lên stack
ret : pop giá trị nằm ở đỉnh stack => nhảy đến địa chỉ vừa tính toán
``` 
1 đoạn ví dụ cho dễ hình dung:
![image](https://hackmd.io/_uploads/SJFsMbzxfg.png)
![image](https://hackmd.io/_uploads/BkrGNWzlzx.png)
debug 1 hồi thì có hàm `api_resolve` vừa resolve `kernel32.dll` 
Hàm `sub_7FF6B01899C8` sẽ là hàm `Custom GetProcAddress` rồi tìm địa chỉ của `VirtualProtect` lưu vào 1 word.
Tương tự resolve và lưu 1 số api...
![image](https://hackmd.io/_uploads/rk-drZfxfx.png)
![image](https://hackmd.io/_uploads/S1D28ZfxGe.png)
![image](https://hackmd.io/_uploads/SyQfPWMxfx.png)
![image](https://hackmd.io/_uploads/HkREw-fezg.png)
![image](https://hackmd.io/_uploads/rkyIwWzxGx.png)
![image](https://hackmd.io/_uploads/Sy4_wWzxGe.png)
![image](https://hackmd.io/_uploads/Sk35PWzxzg.png)
![image](https://hackmd.io/_uploads/ryWTvZMeMl.png)
![image](https://hackmd.io/_uploads/B1yydWGxzg.png)
![image](https://hackmd.io/_uploads/rkqG_ZGgfl.png)
Đến đây thì chương trình gọi `CreateThread`:
![image](https://hackmd.io/_uploads/HkzJg0fxGe.png)
Đây là nơi mà tạo luồng mới
![image](https://hackmd.io/_uploads/r1h-x0zxMl.png)
Chương trình đang load api `clrjit_getJit` từ thư viện`clrjit.dll` thuộc môi trường .NET
![image](https://hackmd.io/_uploads/SJTqoRflfl.png)
Tiếp tục debug thì có antidebug
![image](https://hackmd.io/_uploads/SJKCie7xGg.png)
![image](https://hackmd.io/_uploads/BkjER0MxGx.png)
![image](https://hackmd.io/_uploads/HJPcl17gfg.png)
bypass đơn giản qua thì chương trình gọi `kernel32_VirtualProtect` 
![image](https://hackmd.io/_uploads/S1O5XJQlzg.png)
Xem `sub_7FF6B0189534` nó patch cái gì
```cpp=
__int64 __fastcall sub_7FF6B0189534(__int64 a1, __int64 a2, __int64 a3, unsigned int a4, __int64 *a5, unsigned int *a6)
{
  __int64 v6; // rsi
  unsigned int v11; // ebx
  unsigned int v12; // edi
  int n1600; // ebx
  int v14; // eax
  __int64 result; // rax
  int v16; // edx
  _DWORD v17[18]; // [rsp+30h] [rbp-48h] BYREF

  v6 = qword_7FF6B018B058;            // địa chỉ của đoạn code cần patch
  if ( qword_7FF6B018B058 && !dword_7FF6B018B050 )
  {
    qword_7FF6B018B058 = 0;
    if ( dword_7FF6B018B054 )                   // biến anti-debug
    {
      dword_7FF6B018B050 = 1;
    }
    else
    {
      v11 = dword_7FF6B018B03C;    //size
      v12 = dword_7FF6B018B03C;
      Virtual_protect(v6, (unsigned int)dword_7FF6B018B03C, 64, v17);
      n1600 = sub_7FF6B0189008(v6, v11);
      Virtual_protect(v6, v12, v17[0], v17);
      if ( n1600 == 1600 )   // kiểm tra số clues đã sửa
      {
        v14 = 1;
        dword_7FF6B018B050 = 1;
      }
      else
      {
        v14 = dword_7FF6B018B050;
      }
      if ( !v14 )
        goto LABEL_10;
    }
    Virtual_protect(JIT_vtable, 8, 4, v17);   // tháo hook
    *(_QWORD *)JIT_vtable = compileMethod;   // sau khi patch xong , sửa lại jit_vtable[0] = orig_compileMethod;
    Virtual_protect(JIT_vtable, 8, v17[0], v17);
  }
LABEL_10:
  result = compileMethod(a1, a2, a3, a4, a5, a6);// gọi  compileMethod gốc để compileMethod hiện tại
  if ( !dword_7FF6B018B050 )
  {
    v16 = *a6;
    if ( *a6 >= 0x800 )
    {
      qword_7FF6B018B058 = *a5;  //pending_native_entry
      dword_7FF6B018B03C = v16;  // pending_native_size
    }
  }
  return result;
}
```
Hàm ` sub_7FF6B0189534` sẽ lợi dụng hàm `compileMethod` gốc của `clrjit.dll` để patch 1 đoạn code.
 `sub_7FF6B0189008` : hàm này sẽ loop giải mã .
Đặt breakpoint sau hàm này , ta có :
![image](https://hackmd.io/_uploads/rJ9u1gXgMl.png)
Lúc này hook compileMethod đã gọi `sub_9008` để scan native code của  `.NET` vừa được `JIT` compile. Nếu scan/patch thành công đủ 1600 ô, nó restore lại `JIT vtable` về `compileMethod` gốc.
`result = compileMethod(a1, a2, a3, a4, a5, a6)` (`CorJitResult compileMethod(ICorJitInfo *comp, CORINFO_METHOD_INFO *info, unsigned flags, BYTE nativeEntry, ULONG *nativeSizeOfCode`):
Giải thích toàn bộ về hàm này:
- hàm hook này vẫn gọi hàm `compileMethod` gốc. Hệ thống `JIT` sẽ tiến hành đọc `IL Code` và dịch ra `Native Code` (mã máy) như bình thường.
- Sau khi `JIT` dịch xong, hook kiểm tra kích thước của đoạn Native Code vừa tạo (*a6).
- Nếu kích thước lớn hơn hoặc bằng `0x800` và hàm `sub_9008` giải mã 1600 clues , hệ thống xác định đây chính là hàm mục tiêu chứa dữ liệu map. Địa chỉ vùng nhớ của `Native Code` này (*a5) sẽ được lưu lại vào một biến chờ (`qword_7FF6B018B058`).
- Ở lần gọi tiếp theo , thấy biến chờ được bật, Hàm gọi API `Virtual_protect` để cấp quyền `PAGE_EXECUTE_READWRITE`  cho vùng nhớ `Native Code` chứa dữ liệu map , gọi hàm `sub_7FF6B0189008` để giải mã, khi đủ 1600 , khôi phục lại `compileMethod` gốc.
![image](https://hackmd.io/_uploads/S1b-z6tezx.png)
Đây sẽ là mảng 1600 địa chỉ, mỗi cái sẽ trỏ đến 1 vị trí tạo clues trong `native JIT code` của `GetRegionClues` , để biết thì ta sẽ đến nơi địa chỉ đầu tiên `7FFACE5828D3h`
![image](https://hackmd.io/_uploads/BywJ_ptxGl.png)
![image](https://hackmd.io/_uploads/rJBuYaYxGl.png)
Sau đó nhảy đến `7FFA6E580050h` để patch tiếp  clues tiếp theo, mỗi lần sẽ nhảy `0x50`.
![image](https://hackmd.io/_uploads/SJfZqaKgfl.png)
![image](https://hackmd.io/_uploads/rkMUUAKgfl.png)
Sau khi đủ 10 clues, ghép nó lại rồi tạo cái mới . => dump hết phần này ra rồi viết script parse ra qr
Script giải 
```python
import ida_dbg
import ida_bytes
import json
from pathlib import Path
import struct

OUT_DIR = Path(r"K:\RE_CTF\KMAAAAAAAAAAA2026\chall1\HAHA")
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Stub base lấy từ trampoline:
# mov r11, 7FFA6E580000h
# jmp r11
STUB_BASE = 0x7FFA6E580000

# 1600 clue slots, mỗi stub khoảng 0x50 bytes
STUB_SIZE = 0x50
COUNT = 1600
DUMP_SIZE = STUB_SIZE * COUNT

def read_dbg(addr, size):
    """
    Đọc memory động kết hợp nhiều API để tránh lỗi tương thích phiên bản.
    """
    # Ưu tiên 1: Sử dụng ida_bytes.get_bytes (chỉ cần 2 tham số, trả về bytes)
    data = ida_bytes.get_bytes(addr, size)
    
    if data is None:
        # Ưu tiên 2: Fallback về ida_dbg.read_dbg_memory với đủ 3 tham số
        buf = bytearray(size)
        ret = ida_dbg.read_dbg_memory(addr, buf, size)
        if ret: 
            data = bytes(buf)
            
    if not data:
        raise RuntimeError(f"read_dbg_memory failed at {addr:#x}. Hãy đảm bảo:\n"
                           f"1. Tiến trình đang dừng (Paused) tại breakpoint.\n"
                           f"2. Vùng nhớ {addr:#x} đã được cấp phát tại thời điểm này.")
    
    return data

def s8(x):
    return x - 0x100 if x >= 0x80 else x

def i32(x):
    return struct.unpack("<i", x)[0]

def parse_stub_value(stub):
    """
    Parse dạng:
        mov edx, 0
        add edx, 1
        sub edx, 1
        ...
        cmp [rcx], ecx
        call List<int>.Add
    """
    edx = None
    i = 0

    while i < len(stub):
        # cmp [rcx], ecx -> tới đây là xong value
        if stub[i:i+2] == b"\x39\x09":
            if edx is None:
                raise RuntimeError("hit cmp before edx initialized")
            return edx

        # mov edx, imm32
        if stub[i] == 0xBA and i + 5 <= len(stub):
            edx = i32(stub[i+1:i+5])
            i += 5
            continue

        # xor edx, edx
        if stub[i:i+2] == b"\x33\xD2":
            edx = 0
            i += 2
            continue

        # add edx, imm8
        if stub[i:i+2] == b"\x83\xC2" and i + 3 <= len(stub):
            if edx is None:
                edx = 0
            edx += s8(stub[i+2])
            i += 3
            continue

        # sub edx, imm8
        if stub[i:i+2] == b"\x83\xEA" and i + 3 <= len(stub):
            if edx is None:
                edx = 0
            edx -= s8(stub[i+2])
            i += 3
            continue

        i += 1

    raise RuntimeError("cannot find cmp/call pattern in stub")

# ==========================================
# 1. Dump raw stubs
# ==========================================
data = read_dbg(STUB_BASE, DUMP_SIZE)
stub_path = OUT_DIR / "jit_stubs_region.bin"
stub_path.write_bytes(data)

print("[+] dumped stub region:", stub_path)
print("[+] base =", hex(STUB_BASE))
print("[+] size =", hex(DUMP_SIZE))

# ==========================================
# 2. Parse 1600 values
# ==========================================
values = []

for idx in range(COUNT):
    off = idx * STUB_SIZE
    stub = data[off:off + STUB_SIZE]

    try:
        v = parse_stub_value(stub)
    except Exception as e:
        raise RuntimeError(f"failed at slot {idx}, addr={STUB_BASE + off:#x}: {e}")

    values.append(v)

print("[+] parsed values:", len(values))
print("[+] first 20:", values[:20])

# ==========================================
# 3. Chia thành 160 lines, mỗi line 10 slots
# ==========================================
def clean_line(raw):
    # -1 là padding
    # [0, -1, ...] nghĩa là dòng/cột rỗng
    nonpad = [x for x in raw if x != -1]
    if nonpad == [] or nonpad == [0]:
        return []
    return [x for x in nonpad if x > 0]

lines = []

for i in range(160):
    raw = values[i * 10:i * 10 + 10]
    lines.append(clean_line(raw))

# ==========================================
# 4. Mapping thành 4 region
# ==========================================
regions = []

for r in range(4):
    base = r * 40

    rows = lines[base:base + 20]
    cols = lines[base + 20:base + 40]

    regions.append({
        "rows": rows,
        "cols": cols,
    })

# ==========================================
# 5. Check row_sum == col_sum
# ==========================================
for i, reg in enumerate(regions):
    sr = sum(sum(x) for x in reg["rows"])
    sc = sum(sum(x) for x in reg["cols"])
    print(f"region {i}: row_sum={sr}, col_sum={sc}, ok={sr == sc}")

# ==========================================
# 6. Xuất JSON
# ==========================================
out = {
    "notes": {
        "source": "runtime stub region",
        "stub_base": hex(STUB_BASE),
        "stub_size": hex(STUB_SIZE),
        "slot_count": COUNT,
        "line_count": 160,
        "slot_per_line": 10,
        "regions": 4,
        "region_size": "20x20",
        "global_size": "37x37",
        "offsets": [[0, 0], [0, 17], [17, 0], [17, 17]],
    },
    "values": values,
    "regions": regions,
}

json_path = OUT_DIR / "real_clues_from_stubs.json"
json_path.write_text(json.dumps(out, indent=2), encoding="utf-8")

print("[+] wrote:", json_path)
```
Script parse từ 2 file tạo ra (dài quá mình để tạm đây): https://hackmd.io/@xD0M4XJFRFGX6Xi7upqMOA/ByVVrAtlze
![image](https://hackmd.io/_uploads/H1aONRKlzx.png)
flag : `KMACTF{flag_nayf_laf_flag_thaatj_^^}`

# 4. E = mc^2
## 4.1 main
![image](https://hackmd.io/_uploads/ry8h_NmeGl.png)
file docker:
![image](https://hackmd.io/_uploads/HJgWF4QeMg.png)
file `README.md`:
![image](https://hackmd.io/_uploads/Syy7FEQxzl.png)
![image](https://hackmd.io/_uploads/BJpJp47gMl.png)
![image](https://hackmd.io/_uploads/By2lyHmxzg.png)
![Screenshot 2026-05-26 225009](https://hackmd.io/_uploads/SyQL-SXezl.png)
![Screenshot 2026-05-26 225015](https://hackmd.io/_uploads/B1M8WrmgGg.png)
Hàm main sẽ đọc file png , tách mỗi 7 byte rồi base255-encode, gửi cho các bin được tạo ra từ chương trình, dump ra được file png thì là flag fake.
Dựa vào `README.md` thì ta cần debug nó trên file docker.
Sau khi build docker, ta sẽ kiểm tra xem file pe bằng công cụ readelf.
![image](https://hackmd.io/_uploads/SkisDSQeGl.png)
xem section:
![image](https://hackmd.io/_uploads/S1dLk8Xgzx.png)
ta có section lạ `.rela.tivity` , nó nằm ngay sau `.rela.dyn` và trước `rela.plt` có quyền `WA`(write, alloc) và có kích thước lớn `0x17520`.
Ta cũng sẽ kiểm tra xem các `bin` có gì lạ nốt không
 ![Screenshot 2026-05-27 223547](https://hackmd.io/_uploads/Sko51cVxGe.png)
Có:
- `.sym.p` (bảng symbol động) có cờ `WA`, tên `.sym.p` không nằm trong quy chuẩn định dạng ELF
- `.rela.p` (Bảng relocation): có cờ `WA`, cũng không nằm trong quy chuẩn định dạng ELF.

Như vậy có vẻ 2 file main và các bin sẽ có sự thay đổi khi chạy, thử debug phần `.rela.tivity` xem nó thay đổi như nào 
Relocation trong tệp ELF là quá trình điều chỉnh địa chỉ của các biến, hàm và lệnh trong chương trình.
Trước tiên xem `.rela.tivity` có gì trước khi chạy 
![image](https://hackmd.io/_uploads/Hy5rFDEgGl.png)
Trong file elf thì  Relocation Entry là một chỉ dẫn cung cấp thông tin cho trình liên kết (linker) hoặc hệ điều hành về cách điều chỉnh các địa chỉ bộ nhớ khi chương trình được nạp vào các vùng nhớ khác nhau, mỗi cái trong bảng này sẽ  lưu trữ thông tin về một vị trí nhạy cảm trong code cần được sửa đổi, khi tải chương trình vào bộ nhớ nó sẽ duyệt qua từng Relocation Entry, tính toán , tính toán độ lệch giữa địa chỉ nạp thực tế và địa chỉ mặc định ban đầu, sau đó ghi đè/cập nhật lại địa chỉ mới vào đúng các vị trí đã được đánh dấu.
Đây không phải relocation bình thường , cứ mỗi 3 dòng `R_X86_64_PC32` thì sẽ dùng sửa `R_NONE` thành 1 relocation thật.
Trong cấu trúc `Elf64_Rela` mỗi relocation entry có :
```cpp=
typedef struct {
    uint64_t r_offset;  // +0x00 // vị trí ghi 
    uint64_t r_info;    // +0x08 // type relocation là gì
    int64_t  r_addend;  // +0x10 // gtri phụ
} Elf64_Rela;
```
ta thấy section này bắt đầu từ `0x790`, entry số 4 nằm ở `0x790 + 3*0x18 =  0x7d8` =>
```
0x7d8 = r_offset của entry thứ 4
0x7e0 = r_info   của entry thứ 4 
0x7e8 = r_addend của entry thứ 4
```
`PC32` là `relocation` dùng cho địa chỉ tương đối theo `instruction pointer`. CPU không lưu “địa chỉ tuyệt đối cần nhảy tới”, mà lưu khoảng cách từ vị trí hiện tại tới target.
Ta có công thức `value = S + A - P` (công thức tính offset): 
```
S = địa chỉ symbol
A = addend
P = nơi relocation sẽ ghi vào, tức r_offset
```
Nhìn cột `r_info` , 1 cột relocation elf64 chứa cả symbol index và relocation type: `r_info = (symbol_index << 32) | relocation_type`, tách ra ta có :
```
symbol_index = 0x000000000002 >> 32 = 0
type         = 0x000000000002 & 0xffffffff = 2
```
=> S = 0
Công thức chỉ còn `value = A - P`
Hay `*(uint32_t*)r_offset = r_addend - r_offset;` ( PC32 nghĩa là relative offset 32-bit. Loader chỉ ghi 4 byte nên có `uint32_t`).
áp dụng công thức với đoạn sau : 
![image](https://hackmd.io/_uploads/ryzHXuNxGx.png)
Dòng 1 : sửa `r_offset`: 
 - P = 0x7D8, A = 0x218d0
 - Value = A- P = 0x210f8
 => *(uint32_t *)0x7d8 = 0x210f8; : vậy 4 byte tại `0x7d8` sẽ nhận giá trị `0x210f8`, hay `r_offset = 0x210f8`
 
Dòng 2 :  sửa `r_info`, tương tự như trên ta tính được : `*(uint32_t *)0x7e0 = 0x2;`: ` r_info = 0x2`, ban đầu là `R_X86_64_NONE ` sau thành `R_X86_64_PC32`.
Dòng 3 : sửa `r_addend`:  `*(uint32_t *)0x7e8 = 0xb10f8` => `r_addend = 0xb10f8`
Sau khi biến đổi, entry số 4 sẽ như sau:
```
r_offset = 0x210f8
r_info   = R_X86_64_PC32
r_addend = 0xb10f8
```
Lúc này nó sẽ thực hiện `*(uint32_t *)0x210f8 = 0x90000`
, vậy chương trình sẽ patch `0x210f8` thành` 0x90000`, tiếp theo ta sẽ xem `0x210f8` là cái gì, ở đâu.
![image](https://hackmd.io/_uploads/BJG-quNxzx.png)
![image](https://hackmd.io/_uploads/HJT1cdVxfl.png)
Ta có `.binpack` có địa chỉ `0x1b010` , kích thước tận `0x24322e31` , ta có khoảng cách : `0x1b010 < 0x210f8 < 0x1b010 + 0x24322e31 = 0x2433de41` => vị trí sửa thuộc khoảng này , `.binpack` chính là vùng chứa các file `bin` của ta.
Đến đây xem thử có gì :
`file_offset = section_offset + (VA - section_address)`
=> `file_offset = 0x1a010 + (0x210f8 - 0x1b010)
            = 0x1a010 + 0x60e8
            = 0x200f8`
Như vậy VA `0x210f8` trong parent = file offset `0x200f8` trong file main.
![image](https://hackmd.io/_uploads/H15R8F4efe.png)
Dựa vào output , ta thấy đây là dynamic section `.dynamic`, thuộc file elf con.
```cpp=
typedef struct {
    int64_t  d_tag;   // 8 byte
    uint64_t d_val;   // 8 byte
} Elf64_Dyn;
```
Phân tích:
Entry định nghĩa Kích thước bảng Relocation:
- `tag` (tại 0x200f0): 08 00 00 00 00 00 00 00 -> Giá trị 0x08. Theo chuẩn ELF, 0x08 là cờ `DT_RELASZ` (Tổng kích thước của section chứa Relocation).
- `Value` (tại 0x200f8): 00 00 00 00 00 00 00 00 -> Giá trị 0x0 ( vị trí mà nó thay đổi) => lệnh `*(uint32_t *)0x210f8 = 0x90000` là nó đang sửa `DT_RELASZ = 0x90000`
 
Để củng cố thêm  đây là dynamic section  thật thì xem luôn các phần phía dưới

Entry định nghĩa Kích thước một Relocation Entry:
- `Tag` (tại 0x20100): 09 00 00 00 00 00 00 00 -> Giá trị 0x09. Tương ứng với cờ `DT_RELAENT` (Kích thước của một mục relocation đơn lẻ).
- `Value` (tại 0x20108): 18 00 00 00 00 00 00 00 -> Giá trị 0x18 (24 trong hệ thập phân).

Entry định nghĩa Phiên bản Thư viện (Version Needed):
- Tag (tại 0x20110): fe ff ff 6f 00 00 00 00 -> Giá trị 0x6ffffffe. Đây là cờ `DT_VERNEED`.
- Value (tại `0x20118`): 28 05 40 00 00 00 00 00 -> Giá trị `0x400528`.

Nếu nhìn lại thì `.rela.tivity` có 3980 entries , chia 4 thì đúng bằng 995 => vậy nó sẽ sửa hết các `bin` từ : `DT_RELASZ: 0 -> 0x90000` 
Chạy thử script để chứng minh:
```gdb=
cat > watch_210f8.gdb <<'GDB'
set disassembly-flavor intel
set pagination off

starti

python
import gdb

pid = gdb.selected_inferior().pid
base = None

with open(f"/proc/{pid}/maps") as f:
    for line in f:
        if "/workspace/main" in line and int(line.split()[2], 16) == 0:
            base = int(line.split()[0].split("-")[0], 16)
            break

print(f"[+] main base = {base:#x}")
gdb.execute(f"set $base = {base}")
end

set $target = $base + 0x210f8

printf "[+] target VA 0x210f8 runtime addr = %p\n", $target
printf "[+] before patch:\n"
x/gx $target

watch -l *(int*)$target

continue

printf "\n[+] patch hit!\n"
printf "[+] rip = %p\n", $rip
x/i $rip

printf "\n[+] backtrace:\n"
bt

printf "\n[+] after patch:\n"
x/gx $target

quit
y
GDB
```
![image](https://hackmd.io/_uploads/SyT2aYVxMl.png)
![image](https://hackmd.io/_uploads/By46pYExfe.png)
:white_check_mark: 
## 4.2 child
Tiếp theo phân tích phần child.
![image](https://hackmd.io/_uploads/SkpL19Ngfl.png)
Có:
- `.sym.p` (bảng symbol động) có cờ `WA`, tên `.sym.p` không nằm trong quy chuẩn định dạng ELF (VA 0x804000)
- `.rela.p` (Bảng relocation): có cờ `WA`, cũng không nằm trong quy chuẩn định dạng ELF. (VA 0x1005000)
- `LOAD` : Cờ `WAX`, Loại `NOBITS`, `NOBITS` chỉ định rằng section này không chiếm không gian trên ổ cứng, ghi nạp vào bộ nhớ nó mới được cấp quyền `WAX`.  (VA 0x2249000).

Ta xem tiếp dynamic section của child.
![image](https://hackmd.io/_uploads/B1PPecEgMg.png)
Trong đó:
```
DT_SYMTAB trỏ tới .sym.p
DT_RELA   trỏ tới .rela.p
DT_RELASZ ban đầu = 0 sau thành 0x90000
DT_RELAENT : kích thước 1 entry.
```
=> 0x90000 / 0x18 = 24576 relocation entries
Vậy nếu không có `.rela.tivity`, phần `.rela.p` sẽ không được thực thi do  size = 0. => Tiếp tục debug phần `.rela.p` làm cái gì.
Trước đó cần xem `.sym.p`.
`sym.p` là bảng `symbol` mà `dynamic loader` sẽ dùng.
![image](https://hackmd.io/_uploads/HJ7a_94efx.png)
Khi `.rela.p` : có relocation dùng sym = X, loader sẽ lấy thông tin từ: `.sym.p[X]`.
Ta có các symbol quan trọng sau:
```
sym6  : Value = 0x2249180, Size = 1
sym8  : Value = 0x0,       Size = 8, Type = OS specific 10
sym9  : Value = 0x8040b0,  Size = 1
sym10 : Value = 0x403368,  Size = 8
sym14 : Value = 0x22492f0, Size = 1
sym15 : Value = 0x2249280, Size = 8
sym16 : Value = 0x2249380, Size = 8
sym17 : Value = 0x224a000, Size = 1
```
Có thể thấy có 1 số sym chứa địa chỉ , có:
- `sym6,14,15,16,17` : => trỏ đến vùng `LOAD` có quyền rwx.
![image](https://hackmd.io/_uploads/ryGosq4xMe.png)
-  `sym9` (0x8040b0) : thuộc vào khoảng (`.sym.p: 0x804000 -> 0x805000`) : có thể nó sửa symbol.
- `sym10 (0x403368)` :  trỏ đến data .
![image](https://hackmd.io/_uploads/BJvUo5ExGl.png)
- `sym8: Size = 8, Type = <OS specific>: 10` : trong file elf ,type 10 là cờ `STT_GNU_IFUNC`, IFUNC là gì? Bình thường, loader vá địa chỉ hàm rồi mới chạy. Nhưng với IFUNC, loader buộc phải thực thi hàm đó ngay trong quá trình relocation để lấy được địa chỉ thực sự.

Xem thử `rela.p` sử dụng `symp.b` như nào(phân tích tĩnh)
```python=
python3 - <<'PY'
from pathlib import Path
import struct

d = Path("child_bins/bin_000").read_bytes()

RELA_OFF = 0x4000
RELASZ = 0x90000
ENT = 0x18

interesting = {6,8,9,10,11,12,13,14,15,16,17}

def region(va):
    if 0x804000 <= va < 0x805000:
        return ".sym.p"
    if 0x1005000 <= va < 0x1095000:
        return ".rela.p"
    if 0x2249000 <= va < 0x2264000:
        return "scratch"
    if 0x403000 <= va < 0x404000:
        return ".data"
    return "other"

for idx in range(RELASZ // ENT):
    off = RELA_OFF + idx * ENT
    r_offset, r_info, r_addend = struct.unpack_from("<QQq", d, off)

    typ = r_info & 0xffffffff
    sym = r_info >> 32

    if sym in interesting:
        print(
            f"rela[{idx:05d}] "
            f"off={r_offset:#x} region={region(r_offset):8s} "
            f"type={typ:<3d} sym={sym:<2d} addend={r_addend:#x}"
        )
PY
```
Script này dùng để xem:
`.rela.p` có relocation nào dùng sym6, sym8, sym9, ..., sym17 và relocation đó ghi vào vùng nào: `.sym.p`, `.rela.p`, `scratch`, `.data` hay `other`.
Output:
![image](https://hackmd.io/_uploads/rJ5nmiEeGl.png)
Ta có khung:
```
rela[index]
r_offset = nơi loader sẽ ghi/sửa
region   = r_offset thuộc vùng nào
type     = loại relocation
sym      = dùng symbol từ .sym.p[sym]
addend   = số cộng thêm A
```
Các type quan trọng:
```
type=1  -> R_X86_64_64      : ghi 8 byte = S + A
type=5  -> R_X86_64_COPY    : copy dữ liệu từ symbol sang r_offset, size lấy từ symbol
type=6  -> R_X86_64_GLOB_DAT: ghi địa chỉ symbol vào r_offset, với IFUNC có thể kích hoạt gọi resolver
```
Đoạn đầu ta thấy
```
rela[6]  off=0x8040f8 region=.sym.p type=1 sym=10 addend=0x8
rela[7]  off=0x8040f8 region=.sym.p type=5 sym=10 addend=0x0
rela[8]  off=0x8040f8 region=.sym.p type=1 sym=10 addend=0x18
...
``` 
CÓ : `.sym.p VA = 0x804000`
Ta có layout 1 symbol:
```cpp=
Elf64_Sym {
    uint32_t st_name;   // +0x00
    uint8_t  st_info;   // +0x04
    uint8_t  st_other;  // +0x05
    uint16_t st_shndx;  // +0x06
    uint64_t st_value;  // +0x08
    uint64_t st_size;   // +0x10
}
```
Vậy 
```
sym[i].st_value = 0x804000 + i * 0x18 + 0x8
sym[i].st_size  = 0x804000 + i * 0x18 + 0x10
```
Tiếp tục có :
```
0x8040f8 = sym10.st_value
0x804110 = sym11.st_value
0x804128 = sym12.st_value
0x804140 = sym13.st_value
0x804188 = sym16.st_value
0x8041a0 = sym17.st_value
```
Vậy các dòng trên đang sửa `sym[x].st_value`
- `type=1` là `R_X86_64_64` (ghi 8 byte = S + A) => `sym[x].st_value = sym[y].st_value + addend`
- type=1 dùng symbol ở cột sym làm nguồn S, rồi ghi S + addend vào r_offset.
- Nếu r_offset nằm đúng vào st_value của một symbol, thì relocation đang sửa st_value của symbol đó.

Trong output đã lọc, ta thấy nhiều relocation định kỳ tác động vào `0x804188 = sym16.st_value`.
![image](https://hackmd.io/_uploads/SyN3VABeze.png)
`0x804188`(sym16.st_value). với addend rất nhỏ , tức là di chuyển `sym16.st_value` lên xuống liên tục.
Tiếp tục ta có đoạn sau : 
![image](https://hackmd.io/_uploads/BJu0NjElGe.png)
type=5 là `R_X86_64_COPY`,
Ví dụ ở `rela[18763]` :
```
copy từ sym13.st_value 
copy size sym13.st_size ghi tới 0x2249180
```
=> `R_X86_64_COPY` copy dữ liệu từ địa chỉ resolve được của symbol `sym13`, kích thước lấy từ symbol, rồi ghi vào `r_offset`.
=> `.rela.p` dùng `.sym.p` để quyết định nguồn copy, scratch là vùng đích được ghi bởi relocation.
Ta có Pattern này lặp nhiều lần để tạo ra một byte output tại một slot scratch, Sau đó `r_offset` chuyển sang slot tiếp theo, cách nhau 8 byte:
0x2249800, 0x2249808, ..., 0x2249838..
```
rela[18766] off=0x8040b0 region=.sym.p   type=5   sym=6  addend=0x0
rela[18768] off=0x8041a0 region=.sym.p   type=5   sym=9  addend=0x0
rela[18769] off=0x8040b0 region=.sym.p   type=5   sym=17 addend=0x0
rela[18771] off=0x8041a0 region=.sym.p   type=5   sym=9  addend=0x0
rela[18772] off=0x8040b0 region=.sym.p   type=5   sym=17 addend=0x0
rela[18774] off=0x8041a0 region=.sym.p   type=5   sym=9  addend=0x0
rela[18776] off=0x8040b0 region=.sym.p   type=5   sym=6  addend=0x0
rela[18777] off=0x8041a1 region=.sym.p   type=5   sym=9  addend=0x0
rela[18778] off=0x8040b0 region=.sym.p   type=5   sym=17 addend=0x0
rela[18779] off=0x2249800 region=scratch  type=5   sym=9  addend=0x0
```
trong đó:
```
0x8040b0 = sym7.st_value
0x8041a0 = sym17.st_value
0x2249800 = scratch
```
=>
```
COPY sym6  -> sym7.st_value
COPY sym9  -> sym17.st_value
COPY sym17 -> sym7.st_value
COPY sym9  -> sym17.st_value
...
COPY sym9  -> scratch+0x800
```
=> Có thể nó đang thực hiện các phép copy chéo giữa các symbol  để nhả các bytes(số byte phụ thuộc vào st_size của symbol) gì đấy vào vùng scratch
Sau mỗi lần nhả các bytes đấy , chương trình sẽ thực hiện đoạn sau  :
![image](https://hackmd.io/_uploads/B12_cRBeMe.png)
Tại đây ta có 2 đoạn sử dụng `sym8 type relocation = 6 `.
`type=6` là `R_X86_64_GLOB_DAT`. Với `symbol` thường, `loader` sẽ ghi địa chỉ `symbol` vào `r_offset`. Nhưng `sym8` là `STT_GNU_IFUNC`, nên khi `loader resolve sym8`, nó sẽ gọi `resolver` của `sym8` trước. Giá trị `resolver `trả về được ghi vào `0x2249380`.
Ngay trước mỗi lần type=6, chương trình lại sửa `0x8040c6`, tức `sym8.st_shndx`:
```
rela[19828] off=0x8040c6 type=5 sym=6
rela[19833] off=0x8040c6 type=5 sym=14
```
Điều này cho thấy `.rela.p` cố tình thay đổi metadata của `sym8` trước khi ép loader resolve IFUNC. Vì vậy, `type=6 sym8` được dùng như một cách gọi hàm ẩn trong lúc dynamic loader đang xử lý relocation.
Ta sẽ xem các vùng scratch chứa cái gì
script:
```python=
cat > dump_scratch_after_relap.gdb <<'GDB'
set disassembly-flavor intel
set pagination off

starti

# Dừng tại child main, lúc này ld.so đã xử lý xong .rela.p
b *0x401060
continue

printf "\n[+] reached child main, .rela.p already executed\n"

printf "\n[+] important scratch area 0x2249800:\n"
x/16gx 0x2249800

printf "\n[+] scratch input area 0x2249180:\n"
x/4gx 0x2249180

printf "\n[+] scratch IFUNC resolver area 0x2249300:\n"
x/8i 0x2249300

printf "\n[+] scratch around 0x2249380:\n"
x/8gx 0x2249380

dump memory scratch_after.bin 0x2249000 0x2264000

quit
GDB
```
Chạy `gdb -q -x dump_scratch_after_relap.gdb --args ./child_bins/bin_000_rt AAAAAAAA`
![image](https://hackmd.io/_uploads/Hk58iZ8lfg.png)
Sau khi dừng tại `child main`, vùng scratch+0x800 chứa 8 qword: `34 e3 93 f4 7c ec ff 16`
Các slot cách nhau 8 byte, đúng với pattern các relocation type=5 ghi vào `0x2249800`, `0x2249808`, ..., 0x2249838. Có input `"AAAAAAAA"` đã được copy vào `scratch+0x180`, 
Thử với các input khác nhau: 
![image](https://hackmd.io/_uploads/H10tyGUeMe.png) 
![image](https://hackmd.io/_uploads/H1fj1fUgGg.png)
Vậy vùng có thể `scratch + 0x800..0x838` là output trung gian hoặc nơi chứa các phép biến đổi. 
Bước tiếp theo của ta sẽ là xem hàm `IFUNC` này nó gọi cái gì , trỏ tới đâu.
Ta có script :
```python=
# cat > stop_before_ifunc.gdb <<'GDB'
set disassembly-flavor intel
set pagination off

starti

printf "[+] sym8 initial:\n"
x/3gx 0x8040c0
x/16bx 0x8040c0

watch -l *(unsigned char*)0x8040c6   #(sym8.st_shndx)

commands
silent
set $idx = ($rbx - 0x1005000) / 0x18
if $idx != 19828
  continue
end

printf "\n[+] stopped at rela[19828]\n"
printf "rip = %p\n", $rip
x/i $rip

printf "\n[+] current rela:\n"
printf "rbx = %p\n", $rbx
x/3gx $rbx
printf "rela idx = "
p/d ($rbx - 0x1005000) / 0x18

printf "\n[+] sym8 after rela[19828]:\n"

gdb -q -x stop_before_ifunc.gdb --args ./child_bins/bin_000_rt AAAAAAAA
```
Ý tưởng của script này là :Dừng đúng tại thời điểm `.rela.p` vừa sửa `sym8`, ngay trước `relocation type=6` dùng `sym8` làm `IFUNC`. Sau đó xem `sym8` đang trỏ `resolver` tới đâu.
Output : 
```gdb =
[+] sym8 initial:
0x8040c0:       0x0000000a00000000      0x0000000000000000
0x8040d0:       0x0000000000000008
0x8040c0:       0x00    0x00    0x00    0x00    0x0a    0x00    0x00    0x00
0x8040c8:       0x00    0x00    0x00    0x00    0x00    0x00    0x00    0x00
Hardware watchpoint 1: -location *(unsigned char*)0x8040c6

[+] stopped at rela[19828]
rip = 0x7ffff7feb96f
=> 0x7ffff7feb96f <memcpy+79>:  ret

[+] current rela:
rbx = 0x10792e0
0x10792e0:      0x00000000008040c6      0x0000000600000005
0x10792f0:      0x0000000000000000
rela idx = $1 = 19828

[+] sym8 after rela[19828]:
0x8040c0:       0x0016000a00000000      0x0000000002249300
0x8040d0:       0x0000000000000008
0x8040c0:       0x00    0x00    0x00    0x00    0x0a    0x00    0x16    0x00
0x8040c8:       0x00    0x93    0x24    0x02    0x00    0x00    0x00    0x00

[+] sym8.st_value =
0x8040c8:       0x0000000002249300

[+] disasm sym8.st_value if valid:
   0x2249300 <scratch_space+768>:       add    rbx,0x78
   0x2249307 <scratch_space+775>:       ret
```
Phân tích từng phần : 
```
[+] sym8 initial:
0x8040c0: 0x0000000a00000000  0x0000000000000000
0x8040d0: 0x0000000000000008
```
Đây là trạng thái bộ nhớ ban đầu của cấu trúc Elf64_Sym tương ứng với sym8 tại địa chỉ `0x8040c0`.
- Tại `offset +0x04` (st_info), giá trị là 0x0a. Trong định dạng ELF, 0x0a tương đương với STT_GNU_IFUNC.
- Tại `offset +0x06` (st_shndx - địa chỉ 0x8040c6), giá trị ban đầu là 0x0000.
- Tại `offset +0x08` (st_value), giá trị ban đầu là 0x0000000000000000
=> lúc này chưa trả về resolver nào.

`Hardware watchpoint 1: -location *(unsigned char*)0x8040c6`
Đặt breakpoint tại đây là vì để theo dõi thao tác ghi vào trường st_shndx
```
[+] stopped at rela[19828]
rip = 0x7ffff7feb96f
=> 0x7ffff7feb96f <memcpy+79>:  ret
```
- `rip` đang ở `memcpy+79`: ret vì type=5 là `R_X86_64_COPY`.
- `R_COPY` bản chất gọi `memcpy`, nên watchpoint hit ở cuối memcpy là hợp lý.
```
[+] current rela:
rbx = 0x10792e0
0x10792e0:      0x00000000008040c6      0x0000000600000005
0x10792f0:      0x0000000000000000
rela idx = $1 = 19828
```
- Trong mã nguồn xử lý relocation của glibc trên kiến trúc x86_64, thanh ghi rbx duy trì con trỏ đến mục Elf64_Rela đang thực thi.
- `rela[19828]` dùng `R_COPY` để ghi vào `sym8.st_shndx`.
```gdb=
[+] sym8 after rela[19828]:
0x8040c0:       0x0016000a00000000      0x0000000002249300
0x8040d0:       0x0000000000000008
0x8040c0:       0x00    0x00    0x00    0x00    0x0a    0x00    0x16    0x00
0x8040c8:       0x00    0x93    0x24    0x02    0x00    0x00    0x00    0x00

[+] sym8.st_value =
0x8040c8:       0x0000000002249300
```
- Đây là trạng thái ngay trước `IFUNC` call.
- Dữ liệu tại `0x8040c6` (st_shndx) đã thay đổi từ 0x00 thành 0x16.
- Dữ liệu tại `0x8040c8` (st_value) lưu giá trị `0x0000000002249300`. Giá trị này không do lệnh `rela[19828]` tạo ra mà đã có thể được cập nhật bởi chuỗi các lệnh `R_X86_64_64 (type=1)` trước đó.
```
[+] disasm sym8.st_value if valid:
   0x2249300 <scratch_space+768>:       add    rbx,0x78
   0x2249307 <scratch_space+775>:       ret
``` 
Và tại `0x2249300` thì có đoạn mã trên.
- Lệnh add rbx, 0x78 tác động trực tiếp vào thanh ghi rbx, Tại thời điểm này, rbx đang giữ con trỏ của ld.so duyệt qua mảng relocation.
- Có hằng số `0x78` . Kích thước của một cấu trúc `Elf64_Rela` là `0x18`. Phép chia `0x78 / 0x18 = 5`.
  
=> làm rbx nhảy thêm 5 relocation entries.
=> Vậy là khi `rela[19829] type=6 sym8` chạy và loader gọi `IFUNC resolver`, resolver làm thay đổi con trỏ relocation của loader.
![image](https://hackmd.io/_uploads/r1mEoxLlfl.png)
Như bạn thấy sau lệnh đó , nó nhảy đến rela[19834].
Đến đây , ta có 2 điều quan trọng:
- `type=1 / type=5` lo phần dataflow, tức là sửa symbol và copy state
- `type=6 sym8 IFUNC` lo phần control flow, tức là quyết định nhảy đi đâu trong `.rela.p`.
 
=> Đến đây, `.rela.p` có thể được xem như một relocation VM: `.rela.p` là nơi chứa các instruction, `ld.so`   là engine thực thi, `.sym.p` là state/register table, scratch là memory, còn `IFUNC` resolver dùng  điều khiển control-flow.
Sau khi hiểu control-flow của IFUNC, bước tiếp theo là xem relocation cuối cùng quyết định pass/fail ở đâu.
Đọc lại output cái `rela.p` liệt kê các `sym.b`
![image](https://hackmd.io/_uploads/BJ83dR8lzl.png)
Ta có 1 đoạn ghi gì đó vào 0x2249280, sym15 chỉ đến vùng `.data` , ta sẽ debug
Script
```python=
set disassembly-flavor intel
set pagination off

starti

printf "[+] initial result area:\n"
x/4gx 0x2249280

watch -l *(unsigned long long*)0x2249280

commands
silent
printf "\n[+] result 0x2249280 changed\n"
printf "rip = %p\n", $rip
x/i $rip

printf "\n[+] current rela via rbx:\n"
printf "rbx = %p\n", $rbx
x/3gx $rbx
printf "rela idx = "
p/d ($rbx - 0x1005000) / 0x18

printf "\n[+] result now:\n"
x/4gx 0x2249280

printf "\n[+] slots so far:\n"
x/8gx 0x2249800

printf "\n[+] sym8:\n"
x/3gx 0x8040c0

continue
end

b *0x401060
commands
silent
printf "\n[+] reached main\n"
printf "[+] final result:\n"
x/4gx 0x2249280
printf "[+] final slots:\n"
x/8gx 0x2249800
quit
end

continue
```
script này sẽ xem sự biến đổi của 0x2249280.
Với input AAAAAAAA.
![image](https://hackmd.io/_uploads/BJgjARUlfl.png)
Ban đầu `0x2249280` = 0.
Sau khi qua rela[18897].
![image](https://hackmd.io/_uploads/SJxaR0Lefx.png)
![image](https://hackmd.io/_uploads/B1R9UyPezg.png)

`0x2249280` = 1, các slot vẫn = 0 , lúc này hệ thống mới xử lí byte đầu tiên.
Với input ABCDEFGH.
![image](https://hackmd.io/_uploads/SkIOLJvxMl.png)
![image](https://hackmd.io/_uploads/ryFiIJPefl.png)
Tại thời điểm đó, chỉ slot đầu tiên ở `scratch+0x800` đã được tính xong (`0x34` với `AAAAAAAA`, `0x2f` với `ABCDEFGH`), còn các slot sau vẫn bằng `0`. Đồng thời `sym8.st_shndx` đúng bằng byte đầu tiên đó, còn `sym8.st_value` vẫn trỏ tới resolver `0x2249300`.
Điều này cho thấy `0x2249280` là result bit / fail bit của child: ban đầu được khởi tạo bằng `0`, và nếu execution rơi vào một nhánh relocation thất bại thì nó sẽ bị set thành `1`. Với hai input thử nghiệm, cả hai đều fail ngay ở check đầu tiên.
=> tiếp theo ta sẽ viết 1 emulator .
## 4.3 Emulator
Mục tiêu của emulator là:
```
- mô phỏng `.rela.p`
- tái tạo lại 8 byte trung gian trong `scratch`
```
Các lệnh đã biết : 
```
- `type=1`: ghi `sym.value + addend`
- `type=5`: copy dữ liệu từ symbol sang `r_offset`
- `type=6`: nếu symbol là `STT_GNU_IFUNC`, resolver tại `sym.st_value` sẽ được gọi
```
Script
```python=
#!/usr/bin/env python3
from pathlib import Path
import argparse
import struct

SYMP_BASE = 0x804000
RELA_BASE = 0x1005000
RELA_SIZE = 0x90000
RELA_ENT = 0x18

INPUT_ADDR = 0x2249180


class Memory:
    def __init__(self):
        self.regions = []

    def add_region(self, base, data, name=""):
        self.regions.append([base, bytearray(data), name])

    def find_region(self, addr):
        for base, data, name in self.regions:
            if base <= addr < base + len(data):
                return base, data, name
        return None

    def read(self, addr, size, zero=False):
        out = bytearray()
        for i in range(size):
            cur = addr + i
            reg = self.find_region(cur)
            if reg is None:
                if zero:
                    out.append(0)
                    continue
                raise RuntimeError(f"unmapped read @ {cur:#x}")
            base, data, _ = reg
            out.append(data[cur - base])
        return bytes(out)

    def write(self, addr, data):
        for i, b in enumerate(data):
            cur = addr + i
            reg = self.find_region(cur)
            if reg is None:
                raise RuntimeError(f"unmapped write @ {cur:#x}")
            base, buf, _ = reg
            buf[cur - base] = b

    def u64(self, addr, zero=False):
        return struct.unpack("<Q", self.read(addr, 8, zero=zero))[0]

    def w64(self, addr, value):
        self.write(addr, struct.pack("<Q", value & 0xFFFFFFFFFFFFFFFF))


def map_elf_load_segments(data):
    mem = Memory()

    ehdr = struct.unpack_from("<16sHHIQQQIHHHHHH", data, 0)
    e_phoff = ehdr[5]
    e_phentsize = ehdr[9]
    e_phnum = ehdr[10]

    for i in range(e_phnum):
        off = e_phoff + i * e_phentsize
        p_type, p_flags, p_offset, p_vaddr, p_paddr, p_filesz, p_memsz, p_align = struct.unpack_from(
            "<IIQQQQQQ", data, off
        )

        if p_type != 1:  # PT_LOAD
            continue

        blob = bytearray(data[p_offset:p_offset + p_filesz])
        blob += bytearray(max(0, p_memsz - p_filesz))
        mem.add_region(p_vaddr, blob, f"LOAD[{i}]")

    return mem


def read_sym(mem, idx):
    addr = SYMP_BASE + idx * 0x18
    raw = mem.read(addr, 0x18)

    st_name, st_info, st_other, st_shndx, st_value, st_size = struct.unpack(
        "<IBBHQQ",
        raw,
    )

    return {
        "idx": idx,
        "addr": addr,
        "st_name": st_name,
        "st_info": st_info,
        "st_type": st_info & 0xF,
        "st_bind": st_info >> 4,
        "st_other": st_other,
        "st_shndx": st_shndx,
        "st_value": st_value,
        "st_size": st_size,
    }


def read_rela(mem, idx):
    addr = RELA_BASE + idx * RELA_ENT
    r_offset, r_info, r_addend = struct.unpack("<QQq", mem.read(addr, RELA_ENT))
    typ = r_info & 0xFFFFFFFF
    sym = r_info >> 32

    return {
        "idx": idx,
        "addr": addr,
        "r_offset": r_offset,
        "r_info": r_info,
        "type": typ,
        "sym": sym,
        "addend": r_addend,
    }


def decode_resolver(mem, addr):
    code = mem.read(addr, 16, zero=True)

    # add rbx, imm32 ; ret
    if code[0:3] == b"\x48\x81\xc3" and code[7] == 0xC3:
        imm = struct.unpack("<i", code[3:7])[0]
        return imm, code

    # add rbx, imm8 ; ret
    if code[0:3] == b"\x48\x83\xc3" and code[4] == 0xC3:
        imm = struct.unpack("<b", code[3:4])[0]
        return imm, code

    return None, code


def parse_arg_bytes(s, is_hex):
    if is_hex:
        b = bytes.fromhex(s)
    else:
        b = s.encode()
    return b[:8].ljust(8, b"\x00")


def run_stage1(child_path, argv8, start_pc=0, end_pc=None, trace=True):
    data = Path(child_path).read_bytes()
    mem = map_elf_load_segments(data)
    argv8 = argv8[:8].ljust(8, b"\x00")

    pc = start_pc
    end = RELA_SIZE // RELA_ENT if end_pc is None else min(end_pc + 1, RELA_SIZE // RELA_ENT)

    while 0 <= pc < end:
        rela = read_rela(mem, pc)

        typ = rela["type"]
        sym_idx = rela["sym"]
        r_offset = rela["r_offset"]
        addend = rela["addend"]

        if trace:
            print(
                f"[rela[{pc:05d}]] "
                f"off={r_offset:#x} "
                f"type={typ} "
                f"sym={sym_idx} "
                f"addend={addend:#x}"
            )

        # type 0 = NONE
        if typ == 0:
            if trace:
                print("    op: NONE")
            pc += 1
            continue

        # type 1 = R_X86_64_64
        if typ == 1:
            sym = read_sym(mem, sym_idx)
            value = (sym["st_value"] + addend) & 0xFFFFFFFFFFFFFFFF
            mem.w64(r_offset, value)

            if trace:
                print(
                    f"    op: R_X86_64_64\n"
                    f"        sym{sym_idx}.st_value = {sym['st_value']:#x}\n"
                    f"        write [{r_offset:#x}] = {value:#x}"
                )

            pc += 1
            continue

        # type 5 = R_X86_64_COPY
        if typ == 5:
            sym = read_sym(mem, sym_idx)
            src = sym["st_value"]
            size = sym["st_size"]

            if r_offset == INPUT_ADDR and sym_idx == 13:
                copied = argv8[:size].ljust(size, b"\x00")
                src_desc = "argv[1] hook"
            else:
                copied = mem.read(src, size)
                src_desc = f"{src:#x}"

            mem.write(r_offset, copied)

            if trace:
                preview = copied[:16].hex()
                print(
                    f"    op: R_X86_64_COPY\n"
                    f"        src = {src_desc}\n"
                    f"        size = {size:#x}\n"
                    f"        dst = {r_offset:#x}\n"
                    f"        bytes = {preview}"
                )

            pc += 1
            continue

        # type 6 = GLOB_DAT / IFUNC
        if typ == 6:
            sym = read_sym(mem, sym_idx)

            if sym["st_type"] == 10:  # STT_GNU_IFUNC
                resolver = sym["st_value"]
                imm, code = decode_resolver(mem, resolver)

                if trace:
                    print(
                        f"    op: IFUNC\n"
                        f"        sym{sym_idx}.st_shndx = {sym['st_shndx']:#x}\n"
                        f"        resolver = {resolver:#x}\n"
                        f"        code = {code[:8].hex()}"
                    )

                if imm is not None and imm % RELA_ENT == 0:
                    skip = imm // RELA_ENT
                    next_pc = pc + skip + 1

                    if trace:
                        print(
                            f"        decoded: add rbx, {imm:#x}; ret\n"
                            f"        => jump to rela[{next_pc}]"
                        )

                    pc = next_pc
                    continue

                if trace:
                    print("        resolver pattern unknown")
                break

            else:
                if trace:
                    print(
                        f"    op: GLOB_DAT\n"
                        f"        write [{r_offset:#x}] = sym{sym_idx}.st_value = {sym['st_value']:#x}"
                    )
                mem.w64(r_offset, sym["st_value"])
                pc += 1
                continue

        # các type chưa hiểu ở mốc write-up hiện tại
        print(
            f"    [STOP] encountered unexplained relocation type {typ} "
            f"at rela[{pc}] (off={r_offset:#x}, sym={sym_idx}, addend={addend:#x})"
        )
        break


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("child", help="example: child_bins/bin_000_rt")
    ap.add_argument("arg", help="8-byte ASCII input by default")
    ap.add_argument("--hex", action="store_true", help="treat arg as hex")
    ap.add_argument("--start-pc", type=int, default=0)
    ap.add_argument("--end-pc", type=int, default=None)
    args = ap.parse_args()

    argv8 = parse_arg_bytes(args.arg, args.hex)
    run_stage1(
        args.child,
        argv8,
        start_pc=args.start_pc,
        end_pc=args.end_pc,
        trace=True,
    )


if __name__ == "__main__":
    main()
```
Ta sẽ chạy thử với tham số ` python3 emu_stage1.py child_bins/bin_000_rt AAAAAAAA --start-pc 18763 --end-pc 18897` ( 18763 là nơi sao chép input, còn 18897 là nơi ghi kết quả  )
![image](https://hackmd.io/_uploads/Hk-yhXvgze.png)
Ngay sau bước copy input, VM dùng một loại instruction mới (`type 38`)để ghi `0xb7` vào `0x2249800` (nơi chứa các byte trung gian).
Giờ ta phải xem các type38 này làm gì , nó là `R_X86_64_RELATIVE64`, Trên x86-64, relocation type 38 có semantics chuẩn là:
`*(uint64_t *)r_offset = base + r_addend` , có thể coi đây là lệnh ghi đè dữ liệu (0xb7) vào vùng nhớ trung gian (0x2249800).

Script mới : script trước mình (~~chatgpt~~) chưa mô phỏng lại toàn bộ chương trình mà chỉ chạy 1 khoảng thôi, script này sẽ thực thi tuần tự các entry trong bảng Relocation, nhưng được bổ sung các cơ chế kiểm soát luồng và trích xuất dữ liệu bộ nhớ cụ thể.
```python=    
#!/usr/bin/env python3
from pathlib import Path
import argparse
import struct

SYMP_BASE = 0x804000
RELA_BASE = 0x1005000
RELA_SIZE = 0x90000
RELA_ENT = 0x18

INPUT_ADDR  = 0x2249180
RESULT_ADDR = 0x2249280
SLOT_BASE   = 0x2249800


class Memory:
    def __init__(self):
        self.regions = []

    def add_region(self, base, data, name=""):
        self.regions.append([base, bytearray(data), name])

    def find_region(self, addr):
        for base, data, name in self.regions:
            if base <= addr < base + len(data):
                return base, data, name
        return None

    def read(self, addr, size, zero=False):
        out = bytearray()
        for i in range(size):
            cur = addr + i
            reg = self.find_region(cur)
            if reg is None:
                if zero:
                    out.append(0)
                    continue
                raise RuntimeError(f"unmapped read @ {cur:#x}")
            base, data, _ = reg
            out.append(data[cur - base])
        return bytes(out)

    def write(self, addr, data):
        for i, b in enumerate(data):
            cur = addr + i
            reg = self.find_region(cur)
            if reg is None:
                raise RuntimeError(f"unmapped write @ {cur:#x}")
            base, buf, _ = reg
            buf[cur - base] = b

    def u64(self, addr, zero=False):
        return struct.unpack("<Q", self.read(addr, 8, zero=zero))[0]

    def w64(self, addr, value):
        self.write(addr, struct.pack("<Q", value & 0xFFFFFFFFFFFFFFFF))


def map_elf_load_segments(data):
    mem = Memory()

    ehdr = struct.unpack_from("<16sHHIQQQIHHHHHH", data, 0)
    e_phoff = ehdr[5]
    e_phentsize = ehdr[9]
    e_phnum = ehdr[10]

    for i in range(e_phnum):
        off = e_phoff + i * e_phentsize
        p_type, p_flags, p_offset, p_vaddr, p_paddr, p_filesz, p_memsz, p_align = struct.unpack_from(
            "<IIQQQQQQ", data, off
        )

        if p_type != 1:  # PT_LOAD
            continue

        blob = bytearray(data[p_offset:p_offset + p_filesz])
        blob += bytearray(max(0, p_memsz - p_filesz))
        mem.add_region(p_vaddr, blob, f"LOAD[{i}]")

    return mem


def read_sym(mem, idx):
    addr = SYMP_BASE + idx * 0x18
    raw = mem.read(addr, 0x18)

    st_name, st_info, st_other, st_shndx, st_value, st_size = struct.unpack(
        "<IBBHQQ",
        raw,
    )

    return {
        "idx": idx,
        "addr": addr,
        "st_name": st_name,
        "st_info": st_info,
        "st_type": st_info & 0xF,
        "st_bind": st_info >> 4,
        "st_other": st_other,
        "st_shndx": st_shndx,
        "st_value": st_value,
        "st_size": st_size,
    }


def read_rela(mem, idx):
    addr = RELA_BASE + idx * RELA_ENT
    r_offset, r_info, r_addend = struct.unpack("<QQq", mem.read(addr, RELA_ENT))
    typ = r_info & 0xFFFFFFFF
    sym = r_info >> 32

    return {
        "idx": idx,
        "addr": addr,
        "r_offset": r_offset,
        "r_info": r_info,
        "type": typ,
        "sym": sym,
        "addend": r_addend,
    }


def decode_resolver(mem, addr):
    code = mem.read(addr, 16, zero=True)

    # add rbx, imm32 ; ret
    if code[0:3] == b"\x48\x81\xc3" and code[7] == 0xC3:
        imm = struct.unpack("<i", code[3:7])[0]
        return imm, code


    return None, code


def parse_arg_bytes(s, is_hex):
    if is_hex:
        b = bytes.fromhex(s)
    else:
        b = s.encode()
    return b[:8].ljust(8, b"\x00")


def fmt_u64(x):
    return f"{x:#x}"


def exec_one(mem, rela, argv8, do_log):
    """
    Execute exactly one relocation and return next_pc.
    """
    pc = rela["idx"]
    typ = rela["type"]
    sym_idx = rela["sym"]
    r_offset = rela["r_offset"]
    addend = rela["addend"]

    if do_log:
        print(
            f"[rela[{pc:05d}]] "
            f"off={r_offset:#x} "
            f"type={typ} "
            f"sym={sym_idx} "
            f"addend={addend:#x}"
        )

    # type 0 = NONE
    if typ == 0:
        if do_log:
            print("    op: NONE")
        return pc + 1

    # type 38 = WRITE64 [r_offset] = addend
    if typ == 38:
        before = mem.u64(r_offset, zero=True)
        mem.w64(r_offset, addend)
        after = mem.u64(r_offset, zero=True)

        if do_log:
            print(
                f"    op: WRITE64_IMM\n"
                f"        before = {before:#x}\n"
                f"        write  [{r_offset:#x}] = {addend:#x}\n"
                f"        after  = {after:#x}"
            )
        return pc + 1

    # type 1 = R_X86_64_64
    if typ == 1:
        sym = read_sym(mem, sym_idx)
        value = (sym["st_value"] + addend) & 0xFFFFFFFFFFFFFFFF
        before = mem.u64(r_offset, zero=True)
        mem.w64(r_offset, value)
        after = mem.u64(r_offset, zero=True)

        if do_log:
            print(
                f"    op: R_X86_64_64\n"
                f"        sym{sym_idx}.st_value = {sym['st_value']:#x}\n"
                f"        before = {before:#x}\n"
                f"        write  [{r_offset:#x}] = {value:#x}\n"
                f"        after  = {after:#x}"
            )
        return pc + 1

    # type 5 = R_X86_64_COPY
    if typ == 5:
        sym = read_sym(mem, sym_idx)
        src = sym["st_value"]
        size = sym["st_size"]

        if r_offset == INPUT_ADDR and sym_idx == 13:
            copied = argv8[:size].ljust(size, b"\x00")
            src_desc = "argv[1] hook"
        else:
            copied = mem.read(src, size, zero=True)
            src_desc = f"{src:#x}"

        before = mem.read(r_offset, min(size, 16), zero=True)
        mem.write(r_offset, copied)
        after = mem.read(r_offset, min(size, 16), zero=True)

        if do_log:
            print(
                f"    op: R_X86_64_COPY\n"
                f"        src  = {src_desc}\n"
                f"        size = {size:#x}\n"
                f"        dst  = {r_offset:#x}\n"
                f"        before = {before.hex()}\n"
                f"        bytes  = {copied[:16].hex()}\n"
                f"        after  = {after.hex()}"
            )
        return pc + 1

    # type 6 = GLOB_DAT / IFUNC
    if typ == 6:
        sym = read_sym(mem, sym_idx)

        if sym["st_type"] == 10:  # STT_GNU_IFUNC
            resolver = sym["st_value"]
            imm, code = decode_resolver(mem, resolver)

            if do_log:
                print(
                    f"    op: IFUNC\n"
                    f"        sym{sym_idx}.st_shndx = {sym['st_shndx']:#x}\n"
                    f"        resolver = {resolver:#x}\n"
                    f"        code = {code[:8].hex()}"
                )

            if imm is not None and imm % RELA_ENT == 0:
                skip = imm // RELA_ENT
                next_pc = pc + skip + 1

                if do_log:
                    print(
                        f"        decoded: add rbx, {imm:#x}; ret\n"
                        f"        => jump to rela[{next_pc}]"
                    )
                return next_pc

            if do_log:
                print("        resolver pattern unknown")
            raise RuntimeError(f"unknown IFUNC resolver pattern at rela[{pc}]")

        before = mem.u64(r_offset, zero=True)
        mem.w64(r_offset, sym["st_value"])
        after = mem.u64(r_offset, zero=True)

        if do_log:
            print(
                f"    op: GLOB_DAT\n"
                f"        before = {before:#x}\n"
                f"        write  [{r_offset:#x}] = sym{sym_idx}.st_value = {sym['st_value']:#x}\n"
                f"        after  = {after:#x}"
            )
        return pc + 1

    raise RuntimeError(
        f"unexplained relocation type {typ} at rela[{pc}] "
        f"(off={r_offset:#x}, sym={sym_idx}, addend={addend:#x})"
    )


def run_bootstrap_trace(child_path, argv8, trace_start, trace_end, max_steps=300000):
    data = Path(child_path).read_bytes()
    mem = map_elf_load_segments(data)
    argv8 = argv8[:8].ljust(8, b"\x00")

    pc = 0
    end = RELA_SIZE // RELA_ENT
    steps = 0

    while 0 <= pc < end and steps < max_steps:
        steps += 1
        rela = read_rela(mem, pc)

        do_log = trace_start <= pc <= trace_end
        next_pc = exec_one(mem, rela, argv8, do_log)

        if pc > trace_end and next_pc > trace_end:
            # nếu đã đi qua hẳn cửa sổ trace rồi thì dừng
            break

        pc = next_pc

    slots = [mem.u64(SLOT_BASE + i * 8, zero=True) & 0xff for i in range(8)]
    result = mem.u64(RESULT_ADDR, zero=True)

    print()
    print("[+] summary")
    print(f"[+] bootstrap until trace window done, steps = {steps}")
    print("[+] slots  =", " ".join(f"{x:02x}" for x in slots))
    print(f"[+] result = {result:#x}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("child", help="example: child_bins/bin_000_rt")
    ap.add_argument("arg", help="8-byte ASCII input by default")
    ap.add_argument("--hex", action="store_true", help="treat arg as hex")
    ap.add_argument("--trace-start", type=int, required=True)
    ap.add_argument("--trace-end", type=int, required=True)
    ap.add_argument("--max-steps", type=int, default=300000)
    args = ap.parse_args()

    argv8 = parse_arg_bytes(args.arg, args.hex)
    run_bootstrap_trace(
        args.child,
        argv8,
        trace_start=args.trace_start,
        trace_end=args.trace_end,
        max_steps=args.max_steps,
    )


if __name__ == "__main__":
    main()

```
chạy với ` python3 emu_stage2.py child_bins/bin_000_rt AAAAAAAA --trace-start 18763 --trace-end 18897`.
Output : https://docs.google.com/document/d/1HK0n4Z5mR0ISwC0eCpQq_mHBlYAQ19hFyOcPCP55_8k/edit?usp=sharing
Phân tích output:
![Screenshot 2026-05-30 013357](https://hackmd.io/_uploads/H1ru9fPbfx.png)
![Screenshot 2026-05-30 014056](https://hackmd.io/_uploads/rJHd5Gw-Gg.png)
Copy input  vào `0x2249180`
![Screenshot 2026-05-30 013459](https://hackmd.io/_uploads/S1Bd9GDZfg.png)
Gán `0x2249800` = `0xb7`.
![Screenshot 2026-05-30 013551](https://hackmd.io/_uploads/ryHd9GPZGl.png)
Ghi `0x2249180` vào `0x804098`.
![Screenshot 2026-05-30 013617](https://hackmd.io/_uploads/SJBOcMwbfx.png)
copy 1 byte từ `0x2249180` sang `0x8040b0`(lúc này chứa input).
![Screenshot 2026-05-30 013657](https://hackmd.io/_uploads/r1rO5zDWGe.png)
Ghi đè `sym17.st_value` = `0x224a000`.
Copy 1 byte kích thước từ `0x8040b0` (đang chứa byte input 0x41) sang `0x8041a0` (sym17.st_value). => . Việc ghi đè byte đầu tiên (offset 0) bằng 0x41 sẽ biến đổi chuỗi byte này thành `41 a0 24 02 00 00 00 00`, tương đương với con trỏ địa chỉ `0x224a041`.
![Screenshot 2026-05-30 013810](https://hackmd.io/_uploads/B1eS_czvbfg.png)
đọc từ `0x224a041`(nơi chứa bảng + 1 byte input ) ra `0x83` ghi lại vào `0x8040b0`.
=> Ta có thể suy ra đoạn này là : `a = T1[0x41] = 0x83`;
![Screenshot 2026-05-30 013911](https://hackmd.io/_uploads/H1r_cfwWfe.png)
Đặt lại:  `sym17.st_value = 0x2260000`
Copy 1 byte từ biến đệm `0x8040b0` (chứa kết quả 0x83 từ bước trước) đè vào `0x80041a0`( byte thấp nhất của `sym17.st_value`).
 đọc `0x2260083`(kết quả của phép rela[18771]) từ ra `0xE2`.
=> b = T2[0][0x83] = 0xE2;

Tiếp tục ghi `0x2250000` vào `0x8041a0` (sym17.st_value ).
![image](https://hackmd.io/_uploads/rJijqcdgGx.png)
Sao chép 1 byte từ `0x8040b0` (0xe2) sang `0x8041a0`.
![image](https://hackmd.io/_uploads/rJa6c9dgzx.png)
Ghi `0x2249800` vào `0x804098` (sym6.st_value).
![image](https://hackmd.io/_uploads/rkemsqdlfe.png)
Sao chép 1 byte `b7` từ `0x2249800` sang `0x8040b0`.
![image](https://hackmd.io/_uploads/Syjtsc_eMe.png)
Sao chép 1 byte từ `0x8040b0 ` (0xb7) sang `0x8041a1` ( đây là byte thứ 2 của sym17.value(0x8041a0).
ghi `0xb7` vào byte thứ 2 tương đương với việc cộng `0xb700`
=> Con trỏ `sym17.st_value` hoàn chỉnh là `0x225b7e2 `(0x2250000 + 0xb700 + 0xe2). Nó trỏ chính xác vào ô `[0xb7][0xe2]` của ma trận T3.
![image](https://hackmd.io/_uploads/r1Gtnc_gGg.png)
Sao chép 1 byte từ `sym17.st_value(0x225b7e2)` (0xd5) vào `0x8040b0`.
![image](https://hackmd.io/_uploads/HkaGp9_eGe.png)
Sao chép trạng thái mới `0xd5` từ `0x8040b0` đè trực tiếp lên địa chỉ trạng thái `0x2249800`.
Quá trình lên sẽ lặp lại 8 lần với 1 byte input.
Với sự thay đổi về `0x2260000` , nó sẽ được + thêm `0x100` mỗi vòng.
Ta có thể viết lại như sau:
```cpp=
slot0 = 0xB7;  // khởi tạo

for (int r = 0; r < 8; r++) {
    uint8_t x = input[r];                  // lấy byte thứ r từ argv[1]

    uint8_t a = T1[x];                     // base 0x224a000
    uint8_t b = T2[r][a];                  // base 0x2260000 + r*0x100
    slot0 = T3[slot0][b];                  // base 0x2250000
}

// nhét slot0 vào sym8 rồi gọi IFUNC
sym8.st_value = 0x2249300;
sym8.st_shndx = slot0;
ifunc(sym8);

// với input sai thì nhảy tới fail writer
result = 1;
```
Khi chạy hết kiểm tra các slot khác ta được phần mã hóa của `bin_000` như sau:  
```cpp=
uint8_t seeds[8] = {0xb7, 0xa9, 0x5e, 0xf4, 0xa6, 0x4e, 0x96, 0xab};

for (int s = 0; s < 8; s++) {
    uint8_t slot = seeds[s];

    for (int r = 0; r < 8; r++) {
        uint8_t x = input[r];
        uint8_t a = T1[x];
        uint8_t b = T2[s][r][a];
        slot = T3[slot][b];
    }

    sym8.st_value = 0x2249300;
    sym8.st_shndx = slot;
    ifunc(sym8);   // nếu slot != 0 thì rơi vào fail-writer
}
```
full script giải:
```python=
#!/usr/bin/env python3
from pathlib import Path
import argparse
import struct

try:
    from z3 import Solver, BitVec, BitVecVal, sat
except ImportError:
    raise SystemExit("[-] Missing z3-solver. Cài bằng: pip install z3-solver")

SYMP_BASE = 0x804000
RELA_BASE = 0x1005000
RELA_SIZE = 0x90000
RELA_ENT  = 0x18

T1_BASE   = 0x224A000
T2_BASE   = 0x2260000
T3_BASE   = 0x2250000

SLOT_BASE   = 0x2249800
SLOT_COUNT  = 8

BOOTSTRAP_STOP_PC = 18763
SEED_SCAN_START   = 18764
SEED_SCAN_END     = 19835


class Memory:
    def __init__(self):
        self.regions = []

    def add_region(self, base, data, name=""):
        self.regions.append([base, bytearray(data), name])

    def find_region(self, addr):
        for base, data, name in self.regions:
            if base <= addr < base + len(data):
                return base, data, name
        return None

    def read(self, addr, size, zero=False):
        out = bytearray()
        for i in range(size):
            cur = addr + i
            reg = self.find_region(cur)
            if reg is None:
                if zero:
                    out.append(0)
                    continue
                raise RuntimeError(f"unmapped read @ {cur:#x}")
            base, data, _ = reg
            out.append(data[cur - base])
        return bytes(out)

    def write(self, addr, data):
        for i, b in enumerate(data):
            cur = addr + i
            reg = self.find_region(cur)
            if reg is None:
                raise RuntimeError(f"unmapped write @ {cur:#x}")
            base, buf, _ = reg
            buf[cur - base] = b

    def u64(self, addr, zero=False):
        return struct.unpack("<Q", self.read(addr, 8, zero=zero))[0]

    def w64(self, addr, value):
        self.write(addr, struct.pack("<Q", value & 0xFFFFFFFFFFFFFFFF))


def map_elf_load_segments(data: bytes) -> Memory:
    mem = Memory()

    ehdr = struct.unpack_from("<16sHHIQQQIHHHHHH", data, 0)
    e_phoff = ehdr[5]
    e_phentsize = ehdr[9]
    e_phnum = ehdr[10]

    for i in range(e_phnum):
        off = e_phoff + i * e_phentsize
        p_type, p_flags, p_offset, p_vaddr, p_paddr, p_filesz, p_memsz, p_align = struct.unpack_from(
            "<IIQQQQQQ", data, off
        )

        if p_type != 1:  # PT_LOAD
            continue

        blob = bytearray(data[p_offset:p_offset + p_filesz])
        blob += bytearray(max(0, p_memsz - p_filesz))
        mem.add_region(p_vaddr, blob, f"LOAD[{i}]")

    return mem


def read_sym(mem: Memory, idx: int):
    addr = SYMP_BASE + idx * 0x18
    raw = mem.read(addr, 0x18)
    st_name, st_info, st_other, st_shndx, st_value, st_size = struct.unpack("<IBBHQQ", raw)
    return {
        "idx": idx,
        "st_type": st_info & 0xF,
        "st_value": st_value,
        "st_size": st_size,
        "st_shndx": st_shndx,
    }


def read_rela(mem: Memory, idx: int):
    addr = RELA_BASE + idx * RELA_ENT
    r_offset, r_info, r_addend = struct.unpack("<QQq", mem.read(addr, RELA_ENT))
    typ = r_info & 0xFFFFFFFF
    sym = r_info >> 32
    return {
        "idx": idx,
        "r_offset": r_offset,
        "type": typ,
        "sym": sym,
        "addend": r_addend,
    }


def decode_resolver(mem: Memory, addr: int):
    code = mem.read(addr, 16, zero=True)

    if code[0:3] == b"\x48\x81\xc3" and code[7] == 0xC3:
        return struct.unpack("<i", code[3:7])[0]
    return None


def bootstrap_memory(mem: Memory):
    pc = 0
    end = RELA_SIZE // RELA_ENT

    while 0 <= pc < end and pc < BOOTSTRAP_STOP_PC:
        rela = read_rela(mem, pc)

        typ = rela["type"]
        sym_idx = rela["sym"]
        r_offset = rela["r_offset"]
        addend = rela["addend"]

        if typ == 0:
            pc += 1
            continue

        if typ == 38:
            mem.w64(r_offset, addend)
            pc += 1
            continue

        if typ == 1:
            sym = read_sym(mem, sym_idx)
            mem.w64(r_offset, (sym["st_value"] + addend) & 0xFFFFFFFFFFFFFFFF)
            pc += 1
            continue

        if typ == 5:
            sym = read_sym(mem, sym_idx)
            src = sym["st_value"]
            size = sym["st_size"]
            if size > 0x10000:
                size = 0x10000
            mem.write(r_offset, mem.read(src, size, zero=True))
            pc += 1
            continue

        if typ == 6:
            sym = read_sym(mem, sym_idx)
            if sym["st_type"] == 10:  # STT_GNU_IFUNC
                imm = decode_resolver(mem, sym["st_value"])
                if imm is None or imm % RELA_ENT != 0:
                    raise RuntimeError(f"unknown IFUNC resolver at rela[{pc}]")
                pc = pc + (imm // RELA_ENT) + 1
                continue

            mem.w64(r_offset, sym["st_value"])
            pc += 1
            continue

        raise RuntimeError(f"unexplained relocation type {typ} at rela[{pc}]")


def extract_seeds(mem: Memory):
    seeds = [None] * SLOT_COUNT

    for pc in range(SEED_SCAN_START, SEED_SCAN_END + 1):
        rela = read_rela(mem, pc)
        if rela["type"] != 38:
            continue

        off = rela["r_offset"]
        if SLOT_BASE <= off < SLOT_BASE + SLOT_COUNT * 8 and ((off - SLOT_BASE) % 8 == 0):
            slot = (off - SLOT_BASE) // 8
            if seeds[slot] is None:
                seeds[slot] = rela["addend"] & 0xFF

    if any(x is None for x in seeds):
        raise RuntimeError(f"seed extraction failed: {seeds}")

    return seeds


def extract_t1(mem: Memory):
    t1 = [mem.read(T1_BASE + i, 1, zero=True)[0] for i in range(256)]
    inv = [None] * 256
    for x, y in enumerate(t1):
        inv[y] = x
    if any(v is None for v in inv):
        raise RuntimeError("T1 is not a permutation")
    return t1, inv


def extract_t3_sub(mem: Memory):
    """
    Rút T3 từ bảng thật. Nếu T3 không có dạng acc - y mod 256 thì dừng.
    """
    for acc in range(256):
        for y in range(256):
            got = mem.read(T3_BASE + (acc << 8) + y, 1, zero=True)[0]
            exp = (acc - y) & 0xFF
            if got != exp:
                raise RuntimeError(
                    f"T3 mismatch at acc={acc:02x}, y={y:02x}: got={got:02x}, exp={exp:02x}"
                )
    return True


def extract_matrix_from_t2(mem: Memory):
    """
    Rút M[s][r] trực tiếp từ từng hàng T2.
    Với mỗi row:
        row[z] = M[s][r] * z mod 256
    Nếu một hàng không khớp dạng này thì dừng.
    """
    M = [[0] * 8 for _ in range(8)]

    for s in range(8):
        for r in range(8):
            base = T2_BASE + s * 0x800 + r * 0x100
            row = [mem.read(base + x, 1, zero=True)[0] for x in range(256)]

            m = row[1]
            for z in range(256):
                exp = (m * z) & 0xFF
                if row[z] != exp:
                    raise RuntimeError(
                        f"T2 row slot{s} round{r} is not mul-mod256 at z={z:02x}: "
                        f"got={row[z]:02x}, exp={exp:02x}"
                    )

            M[s][r] = m

    return M


def solve_one_child(path: Path):
    mem = map_elf_load_segments(path.read_bytes())
    bootstrap_memory(mem)

    seeds = extract_seeds(mem)
    _, inv_t1 = extract_t1(mem)
    extract_t3_sub(mem)
    M = extract_matrix_from_t2(mem)

    # z[r] = T1[input[r]]
    z = [BitVec(f"z{i}", 8) for i in range(8)]
    sol = Solver()

    # từ pseudo-code:
    # slot = seed
    # slot = T3[slot][ T2[s][r][z[r]] ]
    #
    # với T3 = subtraction và T2 = M*z:
    # 0 = seed[s] - sum(M[s][r] * z[r]) mod 256
    # <=> sum(M[s][r] * z[r]) = seed[s] mod 256
    for s in range(8):
        expr = BitVecVal(0, 8)
        for r in range(8):
            expr = expr + (BitVecVal(M[s][r], 8) * z[r])
        sol.add(expr == BitVecVal(seeds[s], 8))

    if sol.check() != sat:
        raise RuntimeError(f"{path.name}: UNSAT")

    model = sol.model()
    zvals = [model.eval(v).as_long() & 0xFF for v in z]
    argv8 = bytes(inv_t1[v] for v in zvals)

    return argv8


def base255_decode(argv8: bytes) -> bytes:
    n = 0
    for b in argv8:
        if not (1 <= b <= 255):
            raise RuntimeError(f"invalid base255 digit {b:#x}")
        n = n * 255 + (b - 1)
    return n.to_bytes(7, "big")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("indir", help="thư mục chứa bin_*_rt")
    ap.add_argument("--argv8-out", default="argv8_all.bin")
    ap.add_argument("--decoded-out", default="recovered.bin")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    paths = sorted(Path(args.indir).glob("bin_*_rt"))
    if not paths:
        raise SystemExit("[-] không thấy file bin_*_rt")

    all_argv8 = bytearray()
    all_decoded = bytearray()

    print(f"[+] children = {len(paths)}")

    for i, p in enumerate(paths):
        argv8 = solve_one_child(p)
        chunk7 = base255_decode(argv8)

        all_argv8 += argv8
        all_decoded += chunk7

        if not args.quiet:
            print(f"[{i:03d}] {p.name} argv8={argv8.hex()} chunk7={chunk7.hex()}")

        if (i + 1) % 50 == 0 or (i + 1) == len(paths):
            print(f"[+] progress {i + 1}/{len(paths)}")

    Path(args.argv8_out).write_bytes(all_argv8)
    Path(args.decoded_out).write_bytes(all_decoded)

    print()
    print(f"[+] wrote argv8   -> {args.argv8_out} ({len(all_argv8)} bytes)")
    print(f"[+] wrote decoded -> {args.decoded_out} ({len(all_decoded)} bytes)")
    print(f"[+] first argv8   = {all_argv8[:16].hex()}")
    print(f"[+] first decoded = {all_decoded[:16].hex()}")

    if all_decoded.startswith(b'\x89PNG\r\n\x1a\n'):
        png = Path(args.decoded_out).with_suffix(".png")
        png.write_bytes(all_decoded)
        print(f"[+] PNG detected -> wrote {png}")
    else:
        print("[-] decoded output does not start with PNG header")


if __name__ == "__main__":
    main()
```
flag :
![Screenshot 2026-05-30 010153](https://hackmd.io/_uploads/ryDfcfDZGl.png)
