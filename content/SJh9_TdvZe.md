# Anti1
![image](https://hackmd.io/_uploads/S17ebUowWx.png)
- Chương trình yêu cầu chạy bằng quyền admin và cần nhập input để có flag, mở ida lên xem thử.
- Nhận thấy chương trình có TlsCallback_0, ta kiểm tra xem:
![image](https://hackmd.io/_uploads/SJlVlT5wWx.png)
- Ta thấy có những hằng số như `7B3FA1C0h` và `5A3BB3B0h` được gọi trước hàm `sub_401DF0` và `sub_401F10`, đặt thử breakpoint tại đây xem như thế nào :![image](https://hackmd.io/_uploads/SyUgg6cDWe.png)
Ta có : ![image](https://hackmd.io/_uploads/r1Cbxa9Dbx.png)
-  sau khi tìm hiểu, đây là `Dynamic API Resolution` (kỹ thuật mà chương trình không gọi trực tiếp API qua import table, mà tự tìm và lấy địa chỉ hàm tại runtime rồi mới gọi.).
- Trong đó hàm `sub_D11DF0` có nhiệm vụ tìm `dll`, `sub_D11F10` có nhiệm vụ gọi hàm `API`, sửa lại tên :![image](https://hackmd.io/_uploads/SyxP3ZpcP-l.png)
`NtQueryInformationProcess` là hàm anti-debug , nó sẽ lấy địa chỉ PEB để xem có bị debug hay không, ta có như sau:
![image](https://hackmd.io/_uploads/Bk3rS69wZl.png)
Code C:
```cpp=
_BYTE *__stdcall TlsCallback_0(int a1, int a2, int a3)
{
  int v3; // eax
  _BYTE *result; // eax
  void (__stdcall *v5)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD); // [esp-4h] [ebp-8h] BYREF
  void (__stdcall *v6)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD); // [esp+0h] [ebp-4h]

  v3 = resolve_dll(2067767744);
  v6 = (void (__stdcall *)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD))resolve_API(v3, 1513862064);
  v5 = v6;
  v6(-1, 7, &v5, 4, 0);
  result = v6;
  if ( v6 )
  {
    result = g_data;
    g_data[0] = 116;
  }
  return result;
}
```
## Winmain
Đây là đoạn kiểm tra xem có chạy bằng quyền admin không:![image](https://hackmd.io/_uploads/Syc7869wZe.png)
Sau khi tìm kiếm, đây là hàm chính sau:
```cpp=
LRESULT __stdcall sub_D11350(HWND hWnd, UINT Msg, WPARAM wParam, LPARAM lParam)
{
  const CHAR *v5; // [esp-Ch] [ebp-258h]
  DWORD pdwDataLen; // [esp+0h] [ebp-24Ch] BYREF
  tagPAINTSTRUCT Paint; // [esp+4h] [ebp-248h] BYREF
  _OWORD v8[2]; // [esp+44h] [ebp-208h] BYREF
  __int128 v9; // [esp+64h] [ebp-1E8h]
  CHAR v10[208]; // [esp+74h] [ebp-1D8h] BYREF
  CHAR input[260]; // [esp+144h] [ebp-108h] BYREF

  v8[0] = xmmword_D138D0;
  v8[1] = xmmword_D138E0;
  v9 = xmmword_D138F0;
  memset(v10, 0, sizeof(v10));
  pdwDataLen = 48;
  if ( Msg <= 0xF )
  {
    switch ( Msg )
    {
      case 0xFu:
        BeginPaint(hWnd, &Paint);
        EndPaint(hWnd, &Paint);
        return 0;
      case 1u:
        sub_D112F0(hWnd);
        return 0;
      case 2u:
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(hWnd, Msg, wParam, lParam);
  }
  if ( Msg != 273 )
    return DefWindowProcW(hWnd, Msg, wParam, lParam);
  switch ( (unsigned __int16)wParam )
  {
    case 4u:
      GetWindowTextA(::hWnd, input, 256);       // Lấy input của người dùng
      if ( (unsigned __int8)check(input) )      // Kiểm tra input
      {
        sub_D11000((BYTE *)input, &pdwDataLen);
        if ( pdwDataLen >= 46 )
        {
          BYTE14(v9) = 0;
          MessageBoxA(0, (LPCSTR)v8, "OK", 0);
          return 0;
        }
        v5 = "Wrong";
      }
      else
      {
        v5 = "Wrong check fail";
      }
      MessageBoxA(0, "oh, no", v5, 0);
      return 0;
    case 0x68u:
      DialogBoxParamW(hInstance, (LPCWSTR)0x67, hWnd, DialogFunc, 0);
      return 0;
    case 0x69u:
      DestroyWindow(hWnd);
      return 0;
    default:
      return DefWindowProcW(hWnd, 0x111u, wParam, lParam);
  }
}
```
_ kiểm tra hàm check.
## Hàm check:
```cpp=
char __thiscall check(const char *this)
{
  bool v2; // cl
  int v3; // esi
  int v4; // ecx
  char v5; // bl
  char v6; // cl
  int v7; // eax
  char v8; // al
  int v9; // eax
  void (__stdcall *v10)(_DWORD); // eax
  char result; // al
  char v12; // bl
  int v13; // eax
  unsigned __int8 v14; // cl
  int v15; // eax
  int v16; // eax
  void (__stdcall *v17)(_DWORD); // eax
  void (__stdcall *v18)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD); // [esp-4h] [ebp-25Ch] BYREF
  void (__stdcall *v19)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD); // [esp+10h] [ebp-248h]
  int v20; // [esp+14h] [ebp-244h]
  void (__stdcall *v21)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD); // [esp+18h] [ebp-240h]
  char v22; // [esp+1Fh] [ebp-239h]
  char v23[556]; // [esp+20h] [ebp-238h] BYREF
  int v24; // [esp+24Ch] [ebp-Ch]

  if ( strlen(this) < 0x26 )
    return 0;
  sub_D11FD0(v23, byte_D1501C[(unsigned __int8)byte_D1501C[0] / 0xCu]);
  v2 = v22;
  v3 = 0;
  while ( 2 )
  {
    switch ( dword_D132C8[v3] )
    {
      case 1:
        v4 = dword_D13360[v3];
        v5 = this[dword_D133F8[v3]];
        v22 = NtCurrentPeb()->NtGlobalFlag & 0x70;
        v6 = sub_D12050(v4);
        v7 = v24;
        if ( v24 >= 256 )
          v7 = 0;
        v24 = v7 + 1;
        v2 = byte_D1329F[v7 + 1] == (char)(v5 ^ v6);
        goto LABEL_9;
      case 2:
        v8 = sub_D11600(dword_D13360[v3]);
        goto LABEL_8;
      case 3:
        v8 = sub_D116C0(dword_D13360[v3]);
        goto LABEL_8;
      case 4:
        v8 = sub_D11760(dword_D13360[v3]);
        goto LABEL_8;
      case 5:
        v8 = sub_D11950(dword_D13360[v3]);
        goto LABEL_8;
      case 6:
        v8 = sub_D11AA0(dword_D13360[v3]);
LABEL_8:
        v2 = v8;
        goto LABEL_9;
      case 7:
        v20 = dword_D13360[v3];
        v12 = this[dword_D133F8[v3]];
        v13 = resolve_dll(2067767744);
        v19 = (void (__stdcall *)(_DWORD, _DWORD, _DWORD, _DWORD, _DWORD))resolve_API(v13, 1513862064);
        v21 = 0;
        v18 = v19;
        v19(-1, 31, &v18, 4, 0);
        v21 = v18;
        v14 = sub_D12050(v20);
        v15 = v24;
        if ( v24 >= 256 )
          v15 = 0;
        v24 = v15 + 1;
        if ( byte_D1329F[v15 + 1] != (v14 ^ (unsigned __int8)v12) )
          goto LABEL_20;
        v2 = 1;
        goto LABEL_10;
      default:
LABEL_9:
        if ( !v2 )
        {
LABEL_20:
          v16 = resolve_dll(38312619);
          v17 = (void (__stdcall *)(_DWORD))resolve_API(v16, 838910877);
          v17(0);
          byte_D155B8 = 0;
          return 0;
        }
LABEL_10:
        if ( ++v3 < 38 )
          continue;
        v9 = resolve_dll(38312619);
        v10 = (void (__stdcall *)(_DWORD))resolve_API(v9, 838910877);
        v10(0);
        byte_D155B8 = 0;
        result = 1;
        break;
    }
    return result;
  }
```
Sửa lại cho dễ nhìn: ![image](https://hackmd.io/_uploads/HkhduxjDWx.png)


- Nếu xem các case thì mỗi case có những kỹ thuật anti-debug khác nhau.
### Case 1:
![image](https://hackmd.io/_uploads/BkDyYeoPZx.png)
Ta có được như sau, đổi tên biến cho dễ nhìn:
![image](https://hackmd.io/_uploads/S14d2lovZl.png)
Trên ảnh mình ghi nhầm , khi bị debug sẽ sang trái nhé
![image](https://hackmd.io/_uploads/r1cnz-jw-l.png)

Tổng quan case 1 :
- lấy 1 hằng số từ mảng `tao_key` dựa trên `index`
- Lấy `input` của người dùng , có điều nó sẽ được tráo thứ tự trong mảng `mang_trao_ki_tu`
- Kiểm tra có bị debug không trả kết quả về v24, nếu v22=0 thì không bị debug 
- Cho `seed_chua_key` , `v24`, `default_const` vào `ham_sinh_key`
- XOR `input` với kết quả từ `ham_sinh_key` so sánh với mảng Cipher

### Case 2
![image](https://hackmd.io/_uploads/rJo65Zovbl.png)
- Thử debug, ta có được các `dll` và `GetVersion` như trên.
- chương trình sử dụng `GetVersion` để  lấy phiên bản windows của mình  từ đó  lấy `PrcossHeap` do cấu trúc windows khác nhau thì `Flags` và `ForceFlags` khác nhau.
-  Do dùng win11 , ta có được :
    -  offset `0x40 (Flags)` và `0x44 (ForceFlags)`

Khi một chương trình được chạy bình thường (không debug), hệ điều hành khởi tạo Heap với các giá trị mặc định (thường Flags chỉ có HEAP_GROWABLE = 2).
Khi có debugger, ta có :
```cpp=
HEAP_TAIL_CHECKING_ENABLED (0x20)
HEAP_FREE_CHECKING_ENABLED (0x40)
HEAP_VALIDATE_PARAMETERS_ENABLED (0x40000000)
```
Trong trường hợp Windows 11, chương trình thực hiện phép tính: `Flags (0x40) = HEAP_GROWABLE (2) | 0x20 | 0x40 | 0x40000000 = 0x40000062`

=> Nếu kết quả đọc được từ bộ nhớ khớp với 0x40000062 => phát hiện debugger.
Đến đây thì đoạn mã hóa tương tự case 1
![image](https://hackmd.io/_uploads/BkkXefswbe.png)


### case 3
![image](https://hackmd.io/_uploads/ryxgGfsvZx.png)
Tương tự như trên lấy `kernel32` và `GetVersion` nhưng lần này case2 so sánh với giá trị `40000060h`. Đây là giá trị đại diện cho cờ `ForceFlags`.
`ForceFlags` thường chỉ chứa các cờ kiểm tra (0x20 | 0x40 | 0x40000000), không bao gồm cờ `HEAP_GROWABLE (0x2)`.
=> Còn đoạn mã hóa cũng như case 1:
![image](https://hackmd.io/_uploads/rkFL4fiw-e.png)

### Case 4
![image](https://hackmd.io/_uploads/ryI9NGjw-g.png)
Tiếp tục debug , ta có:
![image](https://hackmd.io/_uploads/HJupczsv-e.png)
![image](https://hackmd.io/_uploads/SJdCqziD-g.png)
=> Ta có hàm API được gọi như sau:
![image](https://hackmd.io/_uploads/HkvmoMiDbx.png)
- Sau khi tìm hiểu thì đây là kỹ thuật [Heap Protection](https://anti-debug.checkpoint.com/), đại khái thì chương trình sẽ dùng HeapWalk để đi quét từng bộ nhớ đang được sử dụng trong Heap. Với mỗi khối nhớ tìm được, nó nhảy xuống phần đuôi . Nó kiểm tra xem phần đuôi đó có chứa các byte 0xAB hay không.Nếu có 0xAB -> Windows đang bật chế độ Debug Heap -> Có Debugger.
- Ta có :
![image](https://hackmd.io/_uploads/r1qSlXsw-e.png)
=> Còn phần mã hóa cũng tương tự case 1: ![image](https://hackmd.io/_uploads/SykDg7iDbe.png)

### Case 5
Tiếp tục debug, ta có các hàm sau:
![image](https://hackmd.io/_uploads/S1U8bQoDWl.png)
![image](https://hackmd.io/_uploads/BJK6WmsPZx.png)
![image](https://hackmd.io/_uploads/HkSRWQjwbl.png)
Code C cho dễ nhìn:
```cpp=
char __fastcall sub_4C1950(int a1, unsigned __int8 a2, int a3)
{
  struct _LIST_ENTRY *v4; // eax
  int (__stdcall *CreateToolhelp32Snapshot)(int, _DWORD); // eax
  int snapshot; // edi
  struct _LIST_ENTRY *v8; // eax
  int (__stdcall *Process32First)(int, _DWORD *); // eax
  struct _LIST_ENTRY *v10; // eax
  struct _LIST_ENTRY *v11; // eax
  void (__stdcall *CloseHandle)(int); // ebx
  char v13; // dl
  char v14; // al
  int (__stdcall *Process32Next)(int, _DWORD *); // [esp+8h] [ebp-238h]
  _DWORD v17[9]; // [esp+10h] [ebp-230h] BYREF
  _BYTE v18[520]; // [esp+34h] [ebp-20Ch] BYREF

  v4 = resolve_dll((void *)0x6AE69F02);
  CreateToolhelp32Snapshot = (int (__stdcall *)(int, _DWORD))resolve_API((int)v4, 1040992138);
  snapshot = CreateToolhelp32Snapshot(2, 0);
  if ( snapshot == -1 )
    return 1;
  v17[0] = 556;
  v8 = resolve_dll((void *)0x6AE69F02);
  Process32First = (int (__stdcall *)(int, _DWORD *))resolve_API((int)v8, 645722533);
  if ( !Process32First(snapshot, v17) )
    return 1;
  v10 = resolve_dll((void *)0x6AE69F02);
  Process32Next = (int (__stdcall *)(int, _DWORD *))resolve_API((int)v10, 42915264);
  v11 = resolve_dll((void *)0x6AE69F02);
  CloseHandle = (void (__stdcall *)(int))resolve_API((int)v11, 1332537868);
  while ( !(unsigned __int8)check_name(v18) )
  {
    if ( !Process32Next(snapshot, v17) )
    {
      v13 = 0;
      goto LABEL_9;
    }
  }
  v13 = 1;
LABEL_9:
  v14 = ham_sinh_key(a1, v13, a3);
  if ( *(int *)(a1 + 556) >= 256 )
    *(_DWORD *)(a1 + 556) = 0;
  if ( Cipher[++*(_DWORD *)(a1 + 556)] == (a2 ^ (unsigned __int8)v14) )
  {
    CloseHandle(snapshot);
    return 1;
  }
  else
  {
    CloseHandle(snapshot);
    return 0;
  }
}
```
Các đoạn check debugger:
- `CreateToolhelp32Snapshot`: Tạo một bản chụp (snapshot) danh sách tất cả các tiến trình đang chạy trên hệ thống.
- `Process32First / Process32Next`: Vòng lặp duyệt qua từng tiến trình trong bản chụp đó
- `checkname(v18)`: Nó lấy tên của tiến trình hiện tại (v18 tương ứng với szExeFile) và kiểm tra xem tên này có nằm trong danh sách các công cụ bị cấm hay không (ví dụ: x64dbg.exe, wireshark.exe, ida.exe, cheatengine.exe...).
- Nếu `checkname` phát hiện debugger, nó chả về v13 = 1, ngược lại = 0.
=> ![image](https://hackmd.io/_uploads/H1Q44Xov-x.png)
Còn lại mã hóa tương tự case 1.
### Case 6
Tiếp tục debug, ta có API sau:
![image](https://hackmd.io/_uploads/SJfWr7iw-e.png)
Code C:
```cpp=
bool __fastcall sub_4C1AA0(int a1, char a2, int a3)
{
  struct _LIST_ENTRY *v5; // eax
  int (__stdcall *v6)(int); // esi
  char v7; // bl
  char v8; // al
  char v9; // al

  v5 = resolve_dll((void *)0x2489AAB);
  v6 = (int (__stdcall *)(int))resolve_API((int)v5, 838910877);
  v7 = v6(1);
  v8 = v6(1);
  if ( byte_4C55B8 )
  {
    if ( v7 == v8 )
      goto LABEL_3;
  }
  else if ( v7 != v8 )
  {
LABEL_3:
    v9 = ham_sinh_key(a1, 1, a3);
    byte_4C55B8 = 1;
    goto LABEL_6;
  }
  v9 = ham_sinh_key(a1, 0, a3);
LABEL_6:
  if ( *(int *)(a1 + 556) >= 256 )
    *(_DWORD *)(a1 + 556) = 0;
  return Cipher[++*(_DWORD *)(a1 + 556)] == (char)(a2 ^ v9);
}
```
- Ta có hàm `BlockInput` sẽ trả về true nếu chặn thành công người dùng sử dụng chuột và bàn phím, hàm này chỉ được chạy khi người dùng có quyền hạn cao `admin`
Ta có đoạn kiểm tra:
```cpp=
v7 = v6(1); // Gọi BlockInput(TRUE) lần 1 -> Lưu vào BL
v8 = v6(1); // Gọi BlockInput(TRUE) lần 2 -> Lưu vào AL
if ( v7 != v8 ) { ... // Phát hiện bất thường -> Nhánh SAI }
```
Tức là: gọi `BlockInput(TRUE)` hai lần liên tiếp và so sánh kết quả.
- Đoạn này sẽ kiểm tra người dùng có đang chạy với quyền admin hay không.
 
Trong TH chạy bằng admin:
- Lần 1 : Thành công -> trả về 1
- Lần 2 : Thất bại do `Blockinput` đã thành công -> trả về 0

=> Phát hiện chạy = quyền admin => đưa vào nhánh sai
Trong TH chạy bằng user thường:
- Lần  1 : Thất bại do user thường không đủ quyền -> trả về 0
- Lần 2 : tiếp tục thất bại.

=> người dùng thường.
=> Có:
![image](https://hackmd.io/_uploads/ryUuY7iD-g.png)
=> Đoạn mã hóa tương tự case 1.

### Case 7.
![image](https://hackmd.io/_uploads/ByP4oXow-l.png)
Có :gọi `NtQueryInformationProcess` với tham số `ProcessDebugFlags (0x1F)`
- Hàm trả về giá trị 0 nếu tiến trình ĐANG BỊ DEBUG.
- Hàm trả về giá trị 1 nếu tiến trình BÌNH THƯỜNG.
=> ![image](https://hackmd.io/_uploads/SyyJCQowWx.png)
=> Còn đoạn mã hóa thì tương tự đoạn case 1.

### Giải
- Như vậy, qua 7 case trên, Ta thấy chương trình sẽ `ham_sinh_key` của ta XOR với input để ra Cipher, trong đó `ham_sinh_key` sẽ nhận các tham số sau:
- `default_const` ( lấy từ g_data  khi đã bypass TLS).
- Kết quả debug ( 0 hoặc 1)
- `tao_key` ( kết quả từ mỗi case)
```cpp=
char __fastcall ham_sinh_key(int a1, char a2, int a3)
{
  int v4; // esi
  char v6; // bl
  int v7; // ecx
  unsigned __int16 v8; // dx
  unsigned int v9; // edx
  char v10; // cl
  unsigned int v11; // edx
  char v12; // al
  bool v13; // zf
  int v14; // ecx
  int v15; // esi
  char v16; // dl
  int a3a; // [esp+14h] [ebp+8h]

  v4 = a3 - 1;
  a3a = 171;
  v6 = 0;
  do
  {
    if ( v4 <= 5 )
    {
      if ( *(_DWORD *)(a1 + 4 * v4 + 16) )
        v8 = *(_WORD *)(a1 + 4 * v4 + 16);
      else
        v8 = *(_WORD *)(a1 + 4 * v4);
      v7 = (v8 >> 1)
         | (unsigned __int16)(((unsigned __int16)(32 * v8) ^ (v8 ^ (unsigned __int16)(4 * (v8 ^ (2 * v8)))) & 0xFFE0) << 10);
      *(_DWORD *)(a1 + 4 * v4 + 16) = v7;
    }
    else
    {
      LOWORD(v7) = 0;
    }
    v9 = v7 & 0x7FF;
    v10 = v7 & 7;
    v11 = v9 >> 3;
    if ( a2 )
      v12 = *(_BYTE *)(a1 + v11 + 44);
    else
      v12 = ~*(_BYTE *)(a1 + v11 + 44);
    v13 = a3a-- == 1;
    *(_BYTE *)(a1 + v11 + 44) = v12 ^ (1 << v10);
  }
  while ( !v13 );
  v14 = a1 + 46;
  v15 = 64;
  do
  {
    v16 = *(_BYTE *)(v14 - 2);
    v14 += 4;
    v6 ^= *(_BYTE *)(v14 - 4) ^ *(_BYTE *)(v14 - 3) ^ *(_BYTE *)(v14 - 5) ^ v16;
    --v15;
  }
  while ( v15 );
  return v6;
}
```
Bây giờ ta sẽ viết script trong trường hợp đã bypass qua hết các anti-debug.
Đầu tiên ta cần lấy được mảng `default_const` trong trường hợp vượt qua TLS:
![image](https://hackmd.io/_uploads/BJ1lx8iw-l.png)
=> Script python:
```python=
import struct

def gen_const(a1, a2, a3):
    # a2 là bytearray (mô phỏng bộ nhớ đệm mutable)
    # a3 là integer
    
    # Helper để đọc/ghi bộ nhớ giống C
    def get_word(offset):
        return struct.unpack_from('<H', a2, offset)[0]
    
    def set_word(offset, val):
        struct.pack_into('<H', a2, offset, val & 0xFFFF)
        
    def get_dword(offset):
        return struct.unpack_from('<I', a2, offset)[0]
    
    def set_dword(offset, val):
        struct.pack_into('<I', a2, offset, val & 0xFFFFFFFF)

    v4 = (a3 - 1) & 0xFFFFFFFF # int
    v18 = 171
    v6 = 0 # char
    
    # Vòng lặp thứ nhất
    while True:
        if v4 <= 5:
            offset_16 = 4 * v4 + 16
            offset_0 = 4 * v4
            
            # if ( *(_DWORD *)&a2[4 * v4 + 16] )
            if get_dword(offset_16) != 0:
                v8 = get_word(offset_16)
            else:
                v8 = get_word(offset_0)
            
            # Tính toán biểu thức phức tạp:
            # v7 = (v8 >> 1) | (unsigned __int16)(((unsigned __int16)(32 * v8) ^ (v8 ^ (unsigned __int16)(4 * (v8 ^ (2 * v8)))) & 0xFFE0) << 10);
            
            # Phân rã biểu thức để đảm bảo thứ tự và cast kiểu chuẩn C (unsigned __int16)
            tmp1 = (2 * v8) & 0xFFFF
            tmp2 = (v8 ^ tmp1) & 0xFFFF
            tmp3 = (4 * tmp2) & 0xFFFF
            tmp4 = (v8 ^ tmp3) & 0xFFFF
            
            # Lưu ý toán tử bitwise: & 0xFFE0
            # Trong C: (a ^ b) & c -> & ưu tiên hơn ^ ??? KHÔNG. 
            # Precedence: + (4), & (8), ^ (9), | (10). 
            # Nhưng code gốc có ngoặc: (v8 ^ ... ) & 0xFFE0.
            
            part_a = (32 * v8) & 0xFFFF
            part_b = (part_a ^ ((tmp4) & 0xFFE0)) & 0xFFFF
            part_c = (part_b << 10) & 0xFFFF
            
            v7 = ((v8 >> 1) | part_c) & 0xFFFFFFFF # v7 là int
            
            set_dword(offset_16, v7)
        else:
            v7 = 0
        
        v9 = v7 & 0x7FF
        v10 = v7 & 7
        v11 = v9 >> 3
        
        # Xử lý mảng a2 tại index v11 + 44
        idx = v11 + 44
        # Đảm bảo mảng đủ lớn (Python list dynamic, C static)
        if idx >= len(a2):
             a2.extend(b'\x00' * (idx - len(a2) + 1))

        if a1:
            v12 = a2[idx]
        else:
            v12 = (~a2[idx]) & 0xFF # Mô phỏng ~ trên unsigned char
            
        # v13 = v18-- == 1;
        v13 = (v18 == 1)
        v18 -= 1
        
        # a2[v11 + 44] = v12 ^ (1 << v10);
        a2[idx] = (v12 ^ (1 << v10)) & 0xFF
        
        if v13:
            break

    # Vòng lặp thứ hai: Hash check
    # v14 = a2 + 46;
    ptr_v14 = 46 
    v15 = 64
    
    while v15 != 0:
        # v16 = *(v14 - 2); 
        v16 = a2[ptr_v14 - 2]
        
        # v14 += 4;
        ptr_v14 += 4
        
        # v6 ^= *(v14 - 4) ^ *(v14 - 3) ^ *(v14 - 5) ^ v16;
        # Lưu ý: ptr_v14 đã tăng 4, nên các offset -4, -3, -5 tính từ vị trí MỚI
        val_minus_4 = a2[ptr_v14 - 4]
        val_minus_3 = a2[ptr_v14 - 3]
        val_minus_5 = a2[ptr_v14 - 5]
        
        v6 = (v6 ^ val_minus_4 ^ val_minus_3 ^ val_minus_5 ^ v16) & 0xFF
        v15 -= 1
        
    return v6

def main():
    # Dữ liệu từ hàm main C
    mang_trao_ki_tu = [9, 18, 15, 3, 4, 23, 6, 7, 8, 22, 10, 11, 33, 13, 14, 27, 16, 37, 17, 19, 20, 21, 5, 34, 24, 25, 26, 2, 12, 29, 30, 31, 32, 28, 0, 35, 36, 1]
    
    tao_key = [1, 3, 1, 1, 2, 1, 3, 1, 2, 2, 4, 4, 1, 3, 4, 4, 4, 1, 2, 1, 4, 1, 4, 3, 1, 2, 4, 4, 2, 2, 1, 3, 4, 2, 1, 2, 2, 3]
    
    # Khởi tạo default_const. 
    # Trong C: unsigned __int8 default_const[] = {54,236,...};
    # Lưu ý: Mảng này bị padding nhiều số 0 ở cuối trong code C.
    raw_bytes = [
        54,236,0,0,54,237,0,0,54,187,0,0,54,140,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        95,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
    ]
    
    # Tạo bytearray đủ lớn (vì gen_const ghi đè lên mảng này)
    # Kích thước an toàn khoảng 1024 bytes
    default_const = bytearray(raw_bytes)
    default_const.extend(b'\x00' * (1024 - len(default_const)))

    cipher = [14,235,243,246,209,107,167,143,61,145,133,43,134,167,107,219,123,110,137,137,24,149,103,202,95,226,84,14,211,62,32,90,126,212,184,16,194,183,0,0]
    
    chon_nhanh = [6, 1, 7, 1, 3, 2, 4, 3, 6, 3, 7, 6, 1, 4, 7, 4, 1, 5, 7, 6, 7, 5, 6, 4, 5, 1, 7, 5, 2, 3, 1, 2, 3, 2, 1, 6, 2, 4]

    # Buffer chứa input (kết quả)
    input = [''] * 40
    
    # Loop 38 lần
    for i in range(38):
        program_val = chon_nhanh[i]
        
        # Mapping logic từ switch-case trong C
        # Case 1, 4, 5: pass 0
        # Case 2, 3, 6, 7: pass 1
        if program_val in [1, 4, 5]:
            arg1 = 0
        elif program_val in [2, 3, 6, 7]:
            arg1 = 1
        else:
            arg1 = 0 # Default (không nên xảy ra)

        tmp = gen_const(arg1, default_const, tao_key[i])
        
        decoded_char = cipher[i] ^ tmp
        
        idx = mang_trao_ki_tu[i]
        if idx < len(input):
            input[idx] = chr(decoded_char)

    print("Input:", "".join(input).strip())

if __name__ == "__main__":
    main()
# Input : I_10v3-y0U__wh3n Y0u=c411..M3 Senor1t4
```
=> Flag :![image](https://hackmd.io/_uploads/BkyCgIiwWe.png)

# Anti4
![image](https://hackmd.io/_uploads/B1y3-wiwWl.png)
- Mở chương trình lên ta thấy chương trình đăng kí 1 ngoại lệ.
- Chương trình gọi `API SetUnhandledExceptionFilter` để đăng ký một hàm `callback` tùy chỉnh có tên là `TopLevelExceptionFilter`. Hàm này sẽ được hệ điều hành gọi khi xảy ra một ngoại lệ (exception) mà chương trình chưa xử lý (unhandled).
![image](https://hackmd.io/_uploads/BkELGwsw-e.png)
- Do lệnh chia cho 0 trên, chương trình sẽ tìm kiếm các Exception Handler đã đăng ký => chương trình nhảy vào `TopLevelExceptionFilter`
## TopLevelExceptionFilter
Ta có hàm `TopLevelExceptionFilter` như sau:
```cpp=
LONG __stdcall TopLevelExceptionFilter(struct _EXCEPTION_POINTERS *ExceptionInfo)
{
  char v2; // [esp+0h] [ebp-1Ch]
  struct _PEB *v3; // [esp+Ch] [ebp-10h]
  bool v4; // [esp+10h] [ebp-Ch]
  int i; // [esp+18h] [ebp-4h]

  v3 = NtCurrentPeb();
  v4 = v3 != (struct _PEB *)0xFFFF4040 && ((int)v3[0x54].NtGlobalFlag1 & 0x70) != 0;
  byte_404083 = v4 ^ 0xCD;                      // byte_404083 = 0xCD
  byte_404082 = v3->BeingDebugged ^ 0xAB;       // byte_404082 = 0xAB
  print(aEnterFlag, v2);
  scan(aS, (char)input);
  memcpy(&input2, input, 0x64u);
  dword_404114 = sub_401400();
  for ( i = 0; i < 17; ++i )
    byte_404640[i] ^= 1u;
  sub_401460(&unk_404652);
  return 0;
}
```
Vào đây ta lại có 2 đoạn anti-debug nữa `v4 = v3 != (struct _PEB *)-49088 && ((int)v3[84].AtlThunkSListPtr & 0x70) != 0;` và `byte_404082 = v3->BeingDebugged ^ 0xAB;`
Với:
- v3 là lấy PEB
- `AtlThunkSListPtr` thực chất là `NtGlobalFlag` ( dựa vào & 0x70 và lấy PEB)
- Có hàm `NtGlobalFlag` sẽ trả về 0x70 nếu chương trình bị debug => phép and sẽ trả về 0x70, => do đó nếu bị debug, `v4` sẽ trả về 1, ngược lại `v4` sẽ trả về 0 => Ta cần khi không bị debug =>  `byte_404083 = 0 ^ OxCD = 0xCD`
- Tiếp tục đến phần `BeingDebugged` , ta có `v3->BeingDebugged` :Truy cập trực tiếp vào trường BeingDebugged tại offset 0x02 của PEB. => Nếu bị debug `v3` sẽ trả về 1, ngược lại `v3` trả về 0 => `byte_404082 = 0 ^ 0xAB = 0xAB` .

Tiếp tục kiểm tra hàm `sub_401400()`:
![image](https://hackmd.io/_uploads/rkvXhuiwZl.png)
 - Hàm này sẽ kiểm tra `sub_401330` xem có `0x99 ^ 0x55 = 0xCC` không, đây là anti-debug `int 3` => Khi không debug `dword_404114` sẽ trả về `0xBEEF`
Quay lại hàm main, ta có :![image](https://hackmd.io/_uploads/BkKQS_ivZg.png)
- Chương trình sẽ XOR 17 kí tự đầu của input với 1.
- ![image](https://hackmd.io/_uploads/Sy-wPdjvZe.png)
-Còn `unk_40652` sẽ là từ kí tự 19 trở đi, kí tự thứ 18 giữ nguyên.
Hàm `sub_401460`:
![image](https://hackmd.io/_uploads/Sk7TDdsw-e.png)
Hàm `sub_401330`:
![image](https://hackmd.io/_uploads/SJQuFuiwZx.png)
- Input từ 19 -> 26 sẽ XOR với 0xAB.
- do *a1 +=9; do a1 là chỗ bắt đầu kí tự thứ 19 => *a1= 19+9 = 28 => kí tự 27 giữ nguyên.
- Input từ 28 -> 39 sẽ mã hóa theo `((2 * *(_BYTE *)(*a1 + j)) | 1) ^ (j + CDh)`
- Tiếp tục a1+=13 ; tương tự như trên; *a1 = 28 + 13 = 41 
=> kí tự thứ 40 giữ nguyên, hàm trả về kí tự thứ 41.
![image](https://hackmd.io/_uploads/S1yjsdjv-x.png)
- Input từ 41 -> 58 , sẽ lấy 2 byte 1 rồi XOR với  dword_404114( 0xBEEF).
- Ta có từ bên trên *a1 = 41 -> *a1 = 41 + 19 = 60 => kí tự thứ 59 giữ nguyên.
Hàm `sub_4011D0` sẽ xử lí kí tự từ 60 trở đi.
![image](https://hackmd.io/_uploads/ryAGRdjPZx.png)
Ta thấy: ở dòng 5, đây là anti-debug 2Dh, ở dòng 8 đây là antide-bug INT3.
![image](https://hackmd.io/_uploads/ByP-NYov-e.png)
Lệnh `INT 2D` sẽ gây ra một ngoại lệ `Breakpoint Exception (0x80000003)` => Được đặt vào trong 1 khối `__try/__expect`, nếu có ngoại lệ và không có debugger, chương trình sẽ chạy vào khối `__expect`
Lệnh `INT 3` ở đây cũng tương tự như trên, luồn đúng của chương trình sẽ chạy vào `__expect` và bỏ qua các câu lệnh dưới `INT 3`
![image](https://hackmd.io/_uploads/By6tiWnP-l.png)
=> Ta có phép biến đổi như sau:
- Input từ 60 đến 64 : `(*(_BYTE *)(i + a1) << (8 - i + 1)) | (*(char *)(i + a1) >> (i - 1));`
- Input thứ 65 giữ nguyên, do kết thức vòng lặp trên a1+4 mà ở dưới a1+ 6, bỏ qua số 5
- Input từ 66 đến 69 : sẽ được lần lượt XOR với 0x37, 0x13, 0xFE, 0xC0.
![image](https://hackmd.io/_uploads/Skzwrf3vWg.png).
- Input 70 được ngữ nguyên
- Còn lại sẽ được trải qua phép biến đổi sau:
- ![image](https://hackmd.io/_uploads/S1nXwGnDWl.png)
![image](https://hackmd.io/_uploads/rJicvG2DWx.png)
Lấy nốt dữ liệu mảng  `byte_404118` nữa là xong.
## Script giải:
```python=
data = [
  0x74, 0x6F, 0x69, 0x35, 0x4F, 0x65, 0x6D, 0x32, 0x32, 0x79, 
  0x42, 0x32, 0x71, 0x55, 0x68, 0x31, 0x6F, 0x5F, 0xDB, 0xCE, 
  0xC9, 0xEF, 0xCE, 0xC9, 0xFE, 0x92, 0x5F, 0x10, 0x27, 0xBC, 
  0x09, 0x0E, 0x17, 0xBA, 0x4D, 0x18, 0x0F, 0xBE, 0xAB, 0x5F, 
  0x9C, 0x8E, 0xA9, 0x89, 0x98, 0x8A, 0x9D, 0x8D, 0xD7, 0xCC, 
  0xDC, 0x8A, 0xA4, 0xCE, 0xDF, 0x8F, 0x81, 0x89, 0x5F, 0x69, 
  0x37, 0x1D, 0x46, 0x46, 0x5F, 0x5E, 0x7D, 0x8A, 0xF3, 0x5F, 
  0x59, 0x01, 0x57, 0x67, 0x06, 0x41, 0x78, 0x01, 0x65, 0x2D, 
  0x7B, 0x0E, 0x57, 0x03, 0x68, 0x5D, 0x07, 0x69, 0x23, 0x55, 
  0x37, 0x60, 0x14, 0x7E, 0x1D, 0x2F, 0x62, 0x5F, 0x62, 0x5F
]
for i in range(17):
    data[i] ^= 1
for i in range(18, 26):
    data[i] ^= 0xAB

for i in range(27, 39):
    data[i] = ((data[i] ^ (i - 27 + 0xCD)) - 1) // 2

for i in range(40, 58):
    if i % 2 == 0: 
        data[i] ^= 0xEF
    else: 
        data[i] ^= 0xBE

for i in range(59, 64):
    shift = i - 59
    data[i] = ((data[i] << shift) & 0xff) | ((data[i] >> (8 - shift)) & 0xff)

data[65] ^= 0x37
data[66] ^= 0x13
data[67] ^= 0xFE
data[68] ^= 0xC0

for i in range(99, 70, -1):
    data[i] ^= data[i - 1]
print("Flag:", end=" ")
for char_code in data:
    print(chr(char_code), end="")
print()
```
![image](https://hackmd.io/_uploads/rkxxy83PZe.png)
# Anti5
![image](https://hackmd.io/_uploads/Skmhc8nDWe.png)
- Anti-debug bằng TLSCallback
- Ta có `WriteProcessMemory` sẽ ghi đè 4byte lên vùng nhớ `loc_4013A2 + 1`  với dữ liệu nguồn là `unk_403140`
=> Đây là lúc phát hiện debugger ![image](https://hackmd.io/_uploads/BkgUkw3DWx.png)
=> Đây mới là hàm chuẩn ![image](https://hackmd.io/_uploads/r1BjJPnwbg.png)
Nhìn ra được đây là thuật toán TEA, ta xem hàm main
```cpp=
int __cdecl main(int argc, const char **argv, const char **envp)
{
  FILE *v3; // eax
  int v4; // ecx
  char v6; // [esp+0h] [ebp-30h]
  int j; // [esp+0h] [ebp-30h]
  unsigned int i; // [esp+8h] [ebp-28h]
  char *Buf2; // [esp+Ch] [ebp-24h]
  signed int len_input; // [esp+10h] [ebp-20h]
  char *input; // [esp+14h] [ebp-1Ch]
  _DWORD key[5]; // [esp+18h] [ebp-18h] BYREF

  strcpy((char *)key, "VdlKe9upfBFkkO0L") // Key cho TEA
  Buf2 = (char *)malloc(0x100u);
  input = (char *)malloc(0x100u);
  memset(input, 0, 0x100u);
  memset(Buf2, 0, 0x100u);
  memcpy(Buf2, &unk_40315C, 0x30u);
  sub_401410("FLAG : ", v6);
  v3 = __acrt_iob_func(0);
  fgets(input, 256, v3);
  len_input = strlen(input);
  v4 = len_input % 8;
  if ( len_input % 8 )
  {
    for ( i = 0; i < 8 - v4; ++i )
      input[len_input - 1 + i] = 10;
    len_input += 8 - v4;
  }
  for ( j = 0; j < len_input / 8; ++j )
  {
    sub_401180(input, key);                     // thuật toán TEA
    if ( memcmp(input, Buf2, 8u) )
    {
      puts("Incorrect");
      exit(0);
    }
    input += 8;
    Buf2 += 8;
  }
  puts("Correct");
  return 1;
}
```
Đến đây thì ta chỉ cần lấy nốt dữ liệu từ `unk_40315C` là xong
### Script giải
```python=
import struct
def tea_decrypt(v0, v1, k):
    sum_val = 0xC6EF3720
    delta   = 0x9E3779B9
    
    for _ in range(32):
        v1 = (v1 - (((v0 << 4) + k[2]) ^ (v0 + sum_val) ^ ((v0 >> 5) + k[3]))) & 0xFFFFFFFF
        v0 = (v0 - (((v1 << 4) + k[0]) ^ (v1 + sum_val) ^ ((v1 >> 5) + k[1]))) & 0xFFFFFFFF
        sum_val = (sum_val - delta) & 0xFFFFFFFF
    return v0, v1
key = [0x4B6C6456, 0x70753965, 0x6B464266, 0x4C304F6B]  #( VdlKe9upfBFkkO0L)

cipher= bytes([
    0x19, 0x2C, 0x30, 0x2A, 0x79, 0xF9, 0x54, 0x02, 
    0xB3, 0xA9, 0x6C, 0xD6, 0x91, 0x80, 0x95, 0x04, 
    0x29, 0x59, 0xE8, 0xA3, 0x0F, 0x79, 0xBD, 0x86, 
    0xAF, 0x05, 0x13, 0x6C, 0xFE, 0x75, 0xDB, 0x2B, 
    0xAE, 0xE0, 0xF0, 0x5D, 0x88, 0x4B, 0x86, 0x89, 
    0x33, 0x66, 0xAC, 0x45, 0x9A, 0x6C, 0x78, 0xA6])
flag_parts = []

for i in range(0, len(cipher), 8):
    block = cipher[i : i+8]
    if len(block) < 8: break 
    
    v0, v1 = struct.unpack('<II', block)
    dec_v0, dec_v1 = tea_decrypt(v0, v1, key)
    part = struct.pack('<II', dec_v0, dec_v1)
    flag_parts.append(part)

full_flag = b"".join(flag_parts)
print(f"{full_flag}")
```
![image](https://hackmd.io/_uploads/B1QODwhPZl.png)
# n1gg4
![image](https://hackmd.io/_uploads/SJNxJ3nDbl.png)
Kiểm tra thử bằng DIE thì ra như sau:
![image](https://hackmd.io/_uploads/BJ0gJ3hDbg.png)
Unpack thì thấy bị lỗi, cần unpack bằng tay :
![image](https://hackmd.io/_uploads/HyLwb23wbe.png)
Tham khảo các unpack bằng tay ở đây:
- https://kienmanowar.wordpress.com/2019/05/24/reversing-with-ida-from-scratch-p14/
-  :https://kienmanowar.wordpress.com/2019/06/05/reversing-with-ida-from-scratch-p15/
## Unpack
![image](https://hackmd.io/_uploads/ByWMP_awWx.png)
- Ta sẽ đặt breakpoint ở đây , để thực hiện lệnh `pusha`
- Tiếp đến sẽ lấy địa chỉ mà con trỏ ESP trỏ đến, ta sẽ đặt breakpoint như sau : ![image](https://hackmd.io/_uploads/SJ9iwdTvZe.png)
![image](https://hackmd.io/_uploads/SkVg_OpwWg.png)
![image](https://hackmd.io/_uploads/SyRZ_d6PWl.png)
Như vậy OEP của chương trình sẽ nằm ở `00401000`
Bây giờ ta sẽ dump file, ![image](https://hackmd.io/_uploads/rysnwqTD-g.png)
Như vậy:
- Start Address (Điểm đầu): 0x400000 (Đây là ImageBase mặc định, bắt đầu tại dòng n1gg4.exe đầu tiên).
- End Address (Điểm cuối): 0x410000, đây là section cuối của file thực thi.
=> ta sẽ có script sau:
```
static main()
{
    auto fp, ea;
    fp = fopen("dump_n1gg4.bin", "wb");
    for ( ea = 0x400000; ea < 0x410000; ea++ )
    {
        fputc(Byte(ea), fp);
    }
    fclose(fp);
}
```
đổi tên file thành .exe
![image](https://hackmd.io/_uploads/Sk-s99pw-e.png)
Để có lại icon ta sẽ dùng PEditor 
![image](https://hackmd.io/_uploads/ryy9sqaDbx.png)
Chọn section -> dumpfixer
![image](https://hackmd.io/_uploads/ByShiqpwbx.png)
![image](https://hackmd.io/_uploads/rJ613cTD-l.png)
Tiếp theo sẽ rebuild IAT bằng Scylla, chọn process của file bị pack, lưu ý : giữ nguyên màn hình của IDA đang dừng lại tại OEP.
![image](https://hackmd.io/_uploads/r1B4nc6w-l.png).
Sửa OEP thành 0041000
![image](https://hackmd.io/_uploads/rJAjn5pwZx.png)
Nhấn IAT autosearch, sau đó Get Import, ta sẽ được như sau:
![image](https://hackmd.io/_uploads/By-E6qTPWe.png)
May mắn không có lỗi gì.
=> Cuối cùng chọn fix dump chọn n1gg4.exe, cuối cùng ta sẽ có file đã unpack hoàn chỉnh, đầy đủ IAT:
![image](https://hackmd.io/_uploads/SkIzRqpPWe.png)
![image](https://hackmd.io/_uploads/ryRXC9pwbx.png)

## Phân tích

Ngay đầu ta có 1 cái `IsDebuggerPresent`
![image](https://hackmd.io/_uploads/HJBpBoTPbe.png)
hàm `sub_40101F`:
![image](https://hackmd.io/_uploads/HkGlDcCDbe.png)
Đến đây thì nó lại nhảy vào `sub_40142`:
![image](https://hackmd.io/_uploads/H1sbFq0vWg.png)
Lại nhảy sang `sub_401065`:
![image](https://hackmd.io/_uploads/rJ32K5CDWg.png)
Đến đây ta có 1 đoạn kiểm tra lỗi, nếu không có gì thì sẽ đẩy địa chỉ của đoạn `loc_40111E` lên stack.
Ấn f8 tiếp chương trình sẽ ra như sau :
![image](https://hackmd.io/_uploads/HJ03iq0wWx.png)
Ở đây ta có `SetUnhandExceptionFilter`, hàm này sẽ đăng kí 1 ngoại lệ, sau đó reset thanh ghi eax, làm thanh ghi `eax = 0` -> `mov eax, [eax]` sẽ bị lỗi do Địa chỉ `0x00000000` không hợp lệ → gây `Access Violation (0xC0000005.)`, do lỗi nó sẽ tìm đoạn xử lí mà `SetUnhandledExceptionFilter` đã đăng kí, ở đây đó chính là `loc_40111E`.
Trong TH bật debugger, nếu để debugger xử lí đoạn ngoại lệ này sẽ gây crash -> ta cần SetIP đến `loc_40111E`
Hàm loc_40111E:![image](https://hackmd.io/_uploads/ry_w69RPWx.png)
Trong hàm sub_401147,ta có đoạn đáng chú ý sau:
![image](https://hackmd.io/_uploads/S1Fm1i0v-e.png)
Ở đây nó gọi `NtQueryInformationProcess` với các tham số sau:
- `ProcessHandle (0FFFFFFFFh)`: Giá trị -1 đại diện cho `Current Process`.
- `ProcessInformationClass (7)`: gọi  `ProcessDebugPort`, nếu có debugger sẽ trả về giá trị khác 0.
- `ProcessInformation (offset dword_403714)`: Địa chỉ vùng nhớ để nhận kết quả trả về.
- `ProcessInformationLength`: Độ dài dữ liệu mong muốn (4 bytes).
- `ReturnLength` : độ dài trả về bao nhiêu cũng được.
=> nếu không có lỗi gì nó sẽ `push offset unk_403001`( đẩy  vùng nhớ `unk_403001` lên ) sau đó sẽ gọi  `sub_4011FF`,![image](https://hackmd.io/_uploads/Skqifi0v-l.png)
Sau khi thực hiện lệnh call, kiểm tra thử vùng nhớ `unk_403001` , ta có 1 phần của flag:![image](https://hackmd.io/_uploads/Sksm8oRP-g.png)
Lúc này, chương trình sẽ trỏ vào đây:
![image](https://hackmd.io/_uploads/r1t88sAwWl.png)
![image](https://hackmd.io/_uploads/B1iKUiCwbe.png)
Đây là đoạn Antidebug bằng cách gọi `GetTickCount` để so sánh thời gian giữa các câu lệnh, nếu dài bất thường -> có debugger.
Trong đoạn trên ta có điều đáng chú ý sau:
- `push offset loc_4012ED`: Đây là địa chỉ của hàm Handler (hàm sẽ chạy khi có lỗi xảy ra).
- `push large dword ptr fs:0`: Lưu địa chỉ của SEH hiện tại lên Stack.
- `mov large fs:0, esp`: Đặt đỉnh Stack hiện tại làm điểm bắt đầu mới cho SEH
=> Nói chung là đăng kí 1 SEH mới.
- lại có 2 antidebug nữa: `INT 3` và `INT 2Dh`, cả 2 đều tạo 1 exception để phát hiện debugger.
![image](https://hackmd.io/_uploads/rkeQwo0vZe.png)
![image](https://hackmd.io/_uploads/H1k-FoCvWx.png)
=> Như vậy, luồng đúng của chương trình sẽ là ở `loc_4012ED` do đây là nơi exception của chương trình được xử lí. => Set IP thẳng đến đấy.
![image](https://hackmd.io/_uploads/B1g85j0vWx.png)
Tuy nhiên nếu nhảy thẳng sang `loc_4012ED` rồi chạy tiếp sẽ gây crash như trên, nhưng nếu setIP tại `004012F1` thì không ( chưa hiểu lắm).
![image](https://hackmd.io/_uploads/BJBlajRPZx.png)
Hàm `sub_401319` lại gọi `loc_401325`:
![image](https://hackmd.io/_uploads/HkIXaiRvWl.png)
 ![image](https://hackmd.io/_uploads/H1hVaoCvZx.png)
Gọi `sub_401553` ta có phần tiếp của flag:
![image](https://hackmd.io/_uploads/SJlMAj0vbx.png)
Gọi `CheckRemoteDebuggerPresent`, bypass xong ta đến đoạn sau:![image](https://hackmd.io/_uploads/rkpFWhRv-e.png)
Bên trong hàm sub_4015B4:
```cpp=
void __stdcall __spoils<ecx> sub_4015B4(PCSTR pszSrch)
{
  unsigned int v1; // kr00_4
  HANDLE Toolhelp32Snapshot; // eax
  const CHAR *v3; // esi

  v1 = __readeflags();
  *((_BYTE *)&loc_4015D4 + 4199870 - (_DWORD)&loc_4015BE) += byte_40320A;
  if ( dword_40374C )
  {
    if ( hModule )
    {
      Toolhelp32Snapshot = CreateToolhelp32Snapshot(0xFu, 0);
      if ( Toolhelp32Snapshot != (HANDLE)-1 )
      {
        hObject = Toolhelp32Snapshot;
        sub_401533(&dword_4035E4, 296);
        dword_4035E4 = 296;
        if ( ((int (__stdcall *)(HANDLE, int *))hModule)(hObject, &dword_4035E4) )
        {
          while ( 1 )
          {
            v3 = pszSrch;
            if ( *pszSrch == 92 )
              v3 = pszSrch + 1;
            if ( StrStrIA(pszFirst, v3) )
              break;
            if ( !((int (__stdcall *)(HANDLE, int *))dword_40374C)(hObject, &dword_4035E4) )
              goto LABEL_10;
          }
        }
        CloseHandle(hObject);
      }
    }
  }
LABEL_10:
  __writeeflags(v1);
}
```
- `Toolhelp32Snapshot = CreateToolhelp32Snapshot(0xFu, 0);` : snapshot toàn bộ hệ thống (tiến trình, luồng, module, heap) để chuẩn bị cho việc duyệt danh sách.
```cpp=
while ( 1 )
{
  v3 = pszSrch;
  if ( *pszSrch == 92 ) // 92 là mã ASCII của ký tự '\'
    v3 = pszSrch + 1;
  
  if ( StrStrIA(pszFirst, v3) ) // So sánh tên
    break;
  
  // Gọi Process32Next, nếu hết danh sách thì thoát
  if ( !((int (__stdcall *)(HANDLE, int *))dword_40374C)(hObject, &dword_4035E4) )
    goto LABEL_10;
}
``` 
Đại khái là cả hàm làm việc như sau:
- Khởi tạo: Gọi `CreateToolhelp32Snapshot` để lấy danh sách process.
- Duyệt: Dùng `Process32First` và `Process32Next` (gọi gián tiếp qua con trỏ hàm) để đi qua từng process.
- Soi: Với mỗi process, lấy tên file (`szExeFile`) so sánh với tên cần tìm (`pszSrch`).
Kết luận:
- Nếu trùng -> Trả về PID => Phát hiện debugger
- Nếu hết danh sách mà không trùng -> Trả về -1 => không phát hiện debugger 
![image](https://hackmd.io/_uploads/Bkhgdn0w-g.png)
Sau khi bypass qua đoạn này , ta sang hàm sub_401394, thì có đoạn flag nữa
![image](https://hackmd.io/_uploads/H1z2shCv-l.png)
![image](https://hackmd.io/_uploads/BkmphhCwWl.png)
![image](https://hackmd.io/_uploads/SJky6h0DZe.png)
`sub_4016D4`:
![image](https://hackmd.io/_uploads/BkyGC20vZe.png)
Gọi lại `sub_405B4`,  bypass qua đó , ta có :
![image](https://hackmd.io/_uploads/rkBjCnRvZx.png)
Lại gọi `sub_405B4` tiếp.![image](https://hackmd.io/_uploads/B1QbJTCvZe.png)
Hàm `sub_401736`:
![image](https://hackmd.io/_uploads/SkPX160vbe.png)
Lại gọi `sub_4015B4`, qua hàm đó ta đến  ![image](https://hackmd.io/_uploads/S1BPJ6CPWx.png)
`sub_4016A4`:
![image](https://hackmd.io/_uploads/BkUKyTAPbg.png)
![image](https://hackmd.io/_uploads/ryF9yT0w-x.png)
![image](https://hackmd.io/_uploads/HJQiyaCw-x.png)
`sub_4010F0`:
![image](https://hackmd.io/_uploads/r1gNl6ADbg.png)
`unk_403036` : Cấp vùng nhớ để truyền flag.
`sub_401108`: Có vẻ là nơi xử lí byte để ra flag.
![image](https://hackmd.io/_uploads/B1Zrlp0vbx.png)
Sau khi chạy hàm trên , ta có thêm đoạn flag nữa :
![image](https://hackmd.io/_uploads/Bki0epCPWx.png)
Đến đây ta có full flag là : `NtQu3ry1nf0rm@t10nPr0(355R@!s33xc3pt!onD3bugPr1v1l3g3St@ckT4m3CCS3lf-P3BF1ndW1nd0wH1d1ng@nt1-R3v3rs3`