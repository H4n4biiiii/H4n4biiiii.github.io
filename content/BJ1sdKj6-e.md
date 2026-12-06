# Brainrot 
## Phân tích
Ta có hàm main như sau : ![image](https://hackmd.io/_uploads/BkpHxcj6-e.png)
Ta thấy chương trình chỉ cho nhận tối đa 32 kí tự.
Rồi cho vào hàm `loc_7FF6F38A1070` để mã hóa và so sánh với `buf2`, nhưng hàm này bị obfus nặng , ngăn phân tích cả tĩnh và động .
Sau đó được hint thì em thử 1 vài input rồi guessing.
```
TH1: 22222222222222222222222222222222 -> E2 9C 65 A1 14 7D 67 73 BF 6C E1 27 E6 41 3C 70 E9 CB 2C D5 02 43 83 57 3D 06 7D 76 06 98 29 A2
TH2: 12345678901234567890123456789012 -> E1 9C 64 A7 13 79 62 79 B4 6E E2 27 E7 47 3B 74 EC C1 27 D7 01 43 82 51 3A 02 78 7C 0D 9A 2A A2
TH3: 11111111111111111111111111111111 -> E1 9F 66 A2 17 7E 64 70 BC 6F E2 24 E5 42 3F 73 EA C8 2F D6 01 40 80 54 3E 05 7E 75 05 9B 2A A1
TH4: 33333333333333333333333333333333 -> E3 9D 64 A0 15 7C 66 72 BE 6D E0 26 E7 40 3D 71 E8 CA 2D D4 03 42 82 56 3C 07 7C 77 07 99 28 A3
```
Ta thấy mỗi phần tử input của ta sẽ được mã hóa độc lập từng cái hay gì đó,  cụ thể chỉ khi ta thay đổi giá trị tại từng vị trí thì chỉ có nó thay đổi thôi chứ không gây ảnh hưởng đến các phần tử đằng sau hay trước .
Ví dụ : 
- tại `input[1]`: nếu là  `1(0x31)`: nó là `0xE1` ở cái  TH `2` và `3`   , còn nếu là `2(0x32)` thì lại là `0xE2`, `3(0x33)` thì là `0xE3`.
- tại `input[2]`: nếu là `2(0x32)` thì thành `0x9C` , nếu là `1(0x31)` thì `0x9F` , `3(0x33)` thì là `0x9D`.
- Các input[i] đằng sau tương tự như thế.
- Hoặc là nhìn tại TH1 và TH2, ta thấy dù nó có khác vị trí đầu đi nữa thì vị trí thứ 2 vẫn thế, TH2 và TH4 dù có khác vị trí thứ 1 và 2 thì vị trí thứ 3 vẫn là `0x64`

Như vậy đây là kiểu mã hóa từng byte 1, khi đã biết được kiểu mã hóa rồi , em thử các phép `+`,`-`, `XOR`.
Sau khi XOR thử các TH , e rút ra đươc :
Tại cột 1:
TH1 : K1 = 0x32 ^ 0xE2 = 0xD0
TH2:  K1 = 0x31 ^ 0xE1 = 0xD0
TH4:  K1 = 0x33 ^ 0xE3 = 0xD0
=> Giá trị khóa tại byte 1 cố định là `0xD0` .
Tại cột 2:
TH1 : K2 = 0x32 ^ 0x9C = 0xAE
TH3 : k2 = 0x31 ^ 0x9F = 0xAE
=> giá trị khóa tại byte 2 cố định là  `0xAE`
=> Như vậy các byte của input sẽ được XOR với 1 giá trị cụ thể.
Ta chỉ cần XOR input với cả cái chương trình trả về là có được full key của bài này.
=> key là : `D0 AE 57 93 26 4F 55 41 8D 5E D3 15 D4 73 0E 42 DB F9 1E E7 30 71 B1 65 0F 34 4F 44 34 AA 1B 90 `
Bây giờ chỉ cần dump 32 bytes từ buf_2 nữa là xong.
## Script
```python=
key_hex = "D0 AE 57 93 26 4F 55 41 8D 5E D3 15 D4 73 0E 42 DB F9 1E E7 30 71 B1 65 0F 34 4F 44 34 AA 1B 90"
enc_hex = "9B ED 04 D0 5D 23 38 20 E2 01 B7 74 B2 06 65 1D B5 96 69 86 49 2E D3 17 7A 5C 10 29 59 C8 24 ED"

# Chuyển đổi hex sang bytes
key_bytes = bytes.fromhex(key_hex)
enc_bytes = bytes.fromhex(enc_hex)

decrypted_bytes = bytes([k ^ e for k, e in zip(key_bytes, enc_bytes)])

print("Hex   :", decrypted_bytes.hex(' ').upper())
print("ASCII :", decrypted_bytes.decode('utf-8', errors='ignore'))
flag = KCSC{lmao_dafuk_noway_bruh_mmb?}
```

# medium_antidebug_revenge
## Phân tích
Ta có hàm main như sau:
![image](https://hackmd.io/_uploads/SJ6Ypqia-l.png)
Kiểm tra tại initterm của chương trình.
![image](https://hackmd.io/_uploads/H1US0qjaWe.png)
gọi đến `sub_7FF6245BCFB0`.
![image](https://hackmd.io/_uploads/SkQDR9s6-x.png)
Cụ thể hàm này sẽ lần lượt gọi đến các hàm ở `off_7FF6245C3B60`.
Ở đó nó sẽ gọi các api sau( bài này sử dụng API_hashing):
`Terminate_process`:
![image](https://hackmd.io/_uploads/S1FnJjipWg.png)
`Virtual Protect` : 
![image](https://hackmd.io/_uploads/H1Z6yjoT-g.png)
`SetUnhandledExceptionFilter`: 
![image](https://hackmd.io/_uploads/rJzdlsjTWe.png)
Bên trong `SetUnhandledExceptionFilter`: 
![image](https://hackmd.io/_uploads/HykCgjjp-e.png)

Hàm này sẽ đăng kí `TopLevelExceptionFilter` là nơi xử lí ngoại lệ. 
```cpp=
__int64 __fastcall TopLevelExceptionFilter(struct _EXCEPTION_POINTERS *ExceptionInfo)
{
  int v3; // edx
  BOOL (__stdcall *TerminateProcess)(HANDLE, UINT); // rbx
  BOOL (__stdcall *TerminateProcess_1)(HANDLE, UINT); // rbx
  __int64 idx; // rax
  __int64 (__fastcall *v7)(); // rdi
  int v8; // [rsp+20h] [rbp-18h] BYREF
  int v9; // [rsp+24h] [rbp-14h] BYREF

  if ( ExceptionInfo->ExceptionRecord->ExceptionCode != 0x80000003 )// exception
    return 0;
  v3 = dword_7FF6245C5694;
  if ( dword_7FF6245C5694 )
  {
    TerminateProcess = TerminateProcess_0;
    v8 = 0;
    ((void (__fastcall *)(BOOL (__stdcall *)(HANDLE, UINT), __int64, __int64, int *))virtual_protect)(
      TerminateProcess_0,
      12,
      64,
      &v8);                                     // virtual protect
    v3 = dword_7FF6245C5694;
    *(_QWORD *)TerminateProcess = qword_7FF6245C5698;
    *((_DWORD *)TerminateProcess + 2) = dword_7FF6245C56A0;
  }
  if ( n2831 < 2831 )                           // biến đếm
  {
    TerminateProcess_1 = TerminateProcess_0;
    idx = dword_7FF6245C5740[n2831++];
    v7 = func_table[idx];
    if ( !v3 )
    {
      qword_7FF6245C5698 = *(_QWORD *)TerminateProcess_0;
      dword_7FF6245C56A0 = *((_DWORD *)TerminateProcess_0 + 2);
      dword_7FF6245C5694 = 1;
    }
    virtual_protect(TerminateProcess_0, 12, 64, &v9, v8);
    *(_WORD *)TerminateProcess_1 = 0xB848;      // mov rax , v7
    *(_QWORD *)((char *)TerminateProcess_1 + 2) = v7;
    *((_WORD *)TerminateProcess_1 + 5) = 0xE0FF;// jmp rax
  }
  ++ExceptionInfo->ContextRecord->Rip;
  return 0xFFFFFFFFLL;
}
```
Kết hợp với hàm main bên trên, ta thấy mỗi khi chương trình gặp int 3 , thì chương trình sẽ nhảy vảo hàm này, patch lại`TerminateProcess` bằng `virtual protect`  thành 1 hàm trong `func_table` và nhảy tới đó và dịch RIP lên 1 đơn vị để bỏ qua byte 0xCC.
![image](https://hackmd.io/_uploads/r1GoEjsTbl.png)
Phần lớn các hàm trong đây chỉ là để làm rối, để cho ta không tìm được cái api quan trọng .
![image](https://hackmd.io/_uploads/Byj3EjopZx.png)
=> để sử dụng được các api quan trọng để xử lí chương trình ( in, xuất,...), chương trình bắt buộc phải resolve nó = > ta tìm các nơi có lệnh call `API_resolve` rồi để cấu hình ida pass to program thôi, nhưng khi pass to program lại out luôn chương trình.
## Lí do
Khi chương trình đăng ký một hàm thông qua API
`SetUnhandledExceptionFilter`, hàm này (ở đây là `TopLevelExceptionFilter`) chỉ được hệ điều hành gọi khi không có debugger nào được đính kèm (attached) vào process.

- Khi gặp lệnh int 3, phần cứng sinh ra ngắt `EXCEPTION_BREAKPOINT` (mã lỗi 0x80000003).
- chương trình sẽ tìm các nơi xử lí lỗi như `VEH`, `SEH` , nó sẽ dùng API `UnhandledExceptionFilter` do hệ điều hành cung cấp qua thư viện `kernelbase.dll`
- Theo thiết kế, nhiệm vụ của `kernelbase!UnhandledExceptionFilter` là kiểm tra xem chương trình có đăng ký một `Custom Filter` nào qua `SetUnhandledExceptionFilter` hay không (ở đây chính là hàm `TopLevelExceptionFilter` ).
- Vấn đề là bên trong hàm `kernelbase!UnhandledExceptionFilter` Trước khi quyết định gọi Custom Filter (TopLevelExceptionFilter), hệ thống thực hiện một bước kiểm tra môi trường:
    - Nó sẽ gọi  `NtQueryInformationProcess` với tham số `ProcessInformationClass` là `ProcessDebugPort (0x07)`.
    - Mặc dù IDA đã "Pass to program", nhưng IDA vẫn đang attached vào process. Do đó, `NtQueryInformationProcess` trả về giá trị `ProcessDebugPort` khác 0 .
- Khi `kernelbase!UnhandledExceptionFilter` nhận thấy `ProcessDebugPort != 0`, khối lệnh rẽ nhánh bên trong hàm này sẽ thực thi logic: Tiến trình đang bị debug.
    - Theo đặc tả của Windows đối với UEF: Nếu phát hiện có debugger, UEF sẽ bỏ qua hoàn toàn hàm Toplevel đã đăng ký. ( Hiểu ngược lại so với doc[https://learn.microsoft.com/en-us/windows/win32/api/errhandlingapi/nf-errhandlingapi-setunhandledexceptionfilter])và exit.![image](https://hackmd.io/_uploads/BJzEb3jpWe.png)

Như vậy để Chuyển hướng được chương trình ta sẽ patch luôn `KERNELBASE.dll:kernelbase_UnhandledExceptionFilter`
Cụ thể khi chương trình đứng tại đầu hàm main , tại sẽ patch tại đầu hàm `UnhandledExceptionFilter`  nhảy đến địa chỉ của `TopLevelExceptionFilter`.
![image](https://hackmd.io/_uploads/BJ_dMhoa-l.png)
![image](https://hackmd.io/_uploads/Byncfho6-e.png)
Như vậy là ta có thể debug được bình thường rồi.
Tại đây ta có `IsDebuggerPresent`
![image](https://hackmd.io/_uploads/ry7cEhoTWg.png)
![image](https://hackmd.io/_uploads/H19n4hia-l.png)
Sửa lại EAX = 0 thôi.
![image](https://hackmd.io/_uploads/rkgyHno6-l.png)
Nhận input và lưu vào `Buf_1`.
Chương trình mã hóa bằng `SystemFunction032`, `SystemFunction002` ![image](https://hackmd.io/_uploads/HyJWS3jaWl.png)
![image](https://hackmd.io/_uploads/Bk2bB2jaZe.png)
Và 1 đoạn 1 TEA custom.![image](https://hackmd.io/_uploads/B1o_rnsaWl.png)

Cả 3 mã hóa  đều dùng 1 key là : `0C34443424140C031h ` 
Cụ thể luồng mã hóa như sau:
`RC4 -> DES DECRYPTED -> RC4 -> TEA -> DES DECRYPTED -> DES DECRYPTED -> DES DECRYPTED -> RC4 -> TEA.`
Rồi so sánh với `Buf_2` : `6FDDFD0C016B085Fh`![image](https://hackmd.io/_uploads/S1vcI2spbg.png)

Sau đó em nhờ AI dựng lại đoạn mã hóa này thì nó như sau:
```cpp=
#include <windows.h>
#include <iostream>
#include <iomanip>

struct USTRING {
    DWORD Length;
    DWORD MaximumLength;
    PVOID Buffer;
};

// Sử dụng WINAPI (stdcall) để đảm bảo an toàn stack
typedef NTSTATUS(WINAPI* pSystemFunction032)(USTRING* data, USTRING* key);
typedef NTSTATUS(WINAPI* pSystemFunction002)(LPVOID data, LPVOID key, LPVOID output);

void custom_tea(uint32_t& Buf1_, uint32_t& v2, uint64_t key) {
    uint32_t v1 = 0;
    uint32_t k_low = (uint32_t)key;
    uint32_t k_high = (uint32_t)(key >> 32);
    int n2 = 2;
    do {
        int v5 = v1 - 1640531527;
        uint32_t v6 = Buf1_ + ((v1 - 1640531527 + v2) ^ (k_high + (v2 >> 5)) ^ (k_low + 16 * v2));
        uint32_t v7 = v2 + ((v5 + v6) ^ (k_high + (v6 >> 5)) ^ (k_low + 16 * v6));
        uint32_t v8 = v6 + ((k_high + (v7 >> 5)) ^ (k_low + 16 * v7) ^ (v5 + v7 - 1640531527));
        int v9 = v5 + v8 - 1640531527;
        v5 += 1013904242;
        uint32_t v10 = v7 + ((k_high + (v8 >> 5)) ^ (k_low + 16 * v8) ^ v9);
        uint32_t v11 = v8 + ((v5 + v10) ^ (k_high + (v10 >> 5)) ^ (k_low + 16 * v10));
        uint32_t v12 = v10 + ((v5 + v11) ^ (k_high + (v11 >> 5)) ^ (k_low + 16 * v11));
        uint32_t v13 = v11 + ((k_high + (v12 >> 5)) ^ (k_low + 16 * v12) ^ (v5 + v12 - 1640531527));
        uint32_t v14 = v12 + ((k_high + (v13 >> 5)) ^ (k_low + 16 * v13) ^ (v5 + v13 - 1640531527));
        uint32_t v15 = v13 + ((v5 + 1013904242 + v14) ^ (k_high + (v14 >> 5)) ^ (k_low + 16 * v14));
        uint32_t v16 = ((v5 + 1013904242 + v15) ^ (k_high + (v15 >> 5)) ^ (k_low + 16 * v15)) + v14;
        uint32_t v17 = v15 + ((v5 + 1013904242 + v16 - 1640531527) ^ (k_high + (v16 >> 5)) ^ (k_low + 16 * v16));
        uint32_t v18 = v16 + ((v5 + 1013904242 + v17 - 1640531527) ^ (k_high + (v17 >> 5)) ^ (k_low + 16 * v17));
        uint32_t v19 = v17 + ((v5 + 2027808484 + v18) ^ (k_high + (v18 >> 5)) ^ (k_low + 16 * v18));
        uint32_t v20 = ((v5 + 2027808484 + v19) ^ (k_high + (v19 >> 5)) ^ (k_low + 16 * v19)) + v18;
        uint32_t v21 = v19 + ((k_high + (v20 >> 5)) ^ (k_low + 16 * v20) ^ (v5 + 2027808484 + v20 - 1640531527));
        int v22 = v5 + 2027808484 + v21 - 1640531527;
        v5 -= 1253254570;
        uint32_t v23 = v20 + ((k_high + (v21 >> 5)) ^ (k_low + 16 * v21) ^ v22);
        uint32_t v24 = v21 + ((v23 + v5) ^ (k_high + (v23 >> 5)) ^ (k_low + 16 * v23));
        uint32_t v25 = ((v24 + v5) ^ (k_high + (v24 >> 5)) ^ (k_low + 16 * v24)) + v23;
        uint32_t v26 = v24 + ((v5 + v25 - 1640531527) ^ (k_high + (v25 >> 5)) ^ (k_low + 16 * v25));
        int v27 = v5 + v26 - 1640531527;
        v5 += 1013904242;
        uint32_t v28 = v25 + (v27 ^ (k_high + (v26 >> 5)) ^ (k_low + 16 * v26));
        uint32_t v29 = v26 + ((v28 + v5) ^ (k_high + (v28 >> 5)) ^ (k_low + 16 * v28));
        uint32_t v30 = v28 + ((v29 + v5) ^ (k_high + (v29 >> 5)) ^ (k_low + 16 * v29));
        uint32_t v31 = v29 + ((v5 + v30 - 1640531527) ^ (k_high + (v30 >> 5)) ^ (k_low + 16 * v30));
        int v32 = v5 + v31 - 1640531527;
        int v33 = v5 + 1013904242;
        uint32_t v34 = v30 + (v32 ^ (k_high + (v31 >> 5)) ^ (k_low + 16 * v31));
        uint32_t v35 = v31 + ((v34 + v33) ^ (k_high + (v34 >> 5)) ^ (k_low + 16 * v34));
        uint32_t v36 = v34 + ((v35 + v33) ^ (k_high + (v35 >> 5)) ^ (k_low + 16 * v35));
        uint32_t v37 = v35 + ((v33 + v36 - 1640531527) ^ (k_high + (v36 >> 5)) ^ (k_low + 16 * v36));
        uint32_t v38 = v36 + ((v33 + v37 - 1640531527) ^ (k_high + (v37 >> 5)) ^ (k_low + 16 * v37));
        uint32_t v39 = v37 + ((v38 + v33 + 1013904242) ^ (k_high + (v38 >> 5)) ^ (k_low + 16 * v38));
        v1 = v33 - 626627285;
        uint32_t v40 = v38 + ((v39 + v33 + 1013904242) ^ (k_high + (v39 >> 5)) ^ (k_low + 16 * v39));
        Buf1_ = v39 + ((v40 + v33 - 626627285) ^ (k_high + (v40 >> 5)) ^ (k_low + 16 * v40));
        v2 = v40 + ((v33 - 626627285 + Buf1_) ^ (k_high + (Buf1_ >> 5)) ^ (k_low + 16 * Buf1_));
    } while (--n2);
}

int main() {
    HMODULE hAdvapi = LoadLibraryA("advapi32.dll");
    if (!hAdvapi) return 1;

    pSystemFunction032 sys032 = (pSystemFunction032)GetProcAddress(hAdvapi, "SystemFunction032");
    pSystemFunction002 sys002 = (pSystemFunction002)GetProcAddress(hAdvapi, "SystemFunction002");

    // Dữ liệu Input "12345678"
    uint8_t data[8] = { '1', '2', '3', '4', '5', '6', '7', '8' };
    // Key từ IDA: 31 C0 40 41 42 43 44 C3
    uint8_t key[8] = { 0x31, 0xC0, 0x40, 0x41, 0x42, 0x43, 0x44, 0xC3 };

    USTRING data_str = { 8, 8, data };
    USTRING key_str = { 8, 8, key };

    uint32_t* buf32 = (uint32_t*)data;
    uint64_t* key64 = (uint64_t*)key;

    std::cout << "[*] Running Pipeline with Input: 12345678" << std::endl;

    // --- PIPELINE 9 BƯỚC ---
    sys032(&data_str, &key_str);          // 1. 032
    sys002(data, key, data);              // 2. 002 (Dùng 3 tham số để tránh Access Violation)
    sys032(&data_str, &key_str);          // 3. 032
    custom_tea(buf32[0], buf32[1], *key64); // 4. TEA
    sys002(data, key, data);              // 5. 002
    sys002(data, key, data);              // 6. 002
    sys002(data, key, data);              // 7. 002
    sys032(&data_str, &key_str);          // 8. 032
    custom_tea(buf32[0], buf32[1], *key64); // 9. TEA

    std::cout << "[+] Final Result (Hex): ";
    for (int i = 0; i < 8; i++) printf("%02X ", data[i]);
    std::cout << std::endl;

    return 0;
}
```
![Screenshot 2026-04-26 230042](https://hackmd.io/_uploads/rkyp8hi6-x.png)
![image](https://hackmd.io/_uploads/H1pbPnjaWl.png)

Như vậy là giống với chương trình rồi , giờ thì nhờ AI tiếp viết cái decrypted thôi.
Script:
```cpp=
#include <windows.h>
#include <iostream>
#include <iomanip>
#include <cstdint>
#include <cstring>

struct USTRING {
    DWORD Length;
    DWORD MaximumLength;
    PVOID Buffer;
};

// Khai báo API: 032 là RC4, 001 là DES Encrypt
typedef NTSTATUS(WINAPI* pSystemFunction032)(USTRING* data, USTRING* key);
typedef NTSTATUS(WINAPI* pSystemFunction001)(LPVOID data, LPVOID key, LPVOID output);

// ---------------------------------------------------------
// HÀM INVERSE TEA (Dịch ngược cực kỳ gọn gàng)
// ---------------------------------------------------------
void custom_tea_decrypt(uint32_t& Buf1_, uint32_t& v2, uint64_t key) {
    uint32_t v0 = Buf1_, v1 = v2;
    // 0x9E3779B9 * 32 rounds = 0xC6EF3720
    uint32_t sum = 0xC6EF3720; 
    uint32_t delta = 0x9E3779B9;
    
    uint32_t k_low = (uint32_t)key;
    uint32_t k_high = (uint32_t)(key >> 32);

    for (int i = 0; i < 32; i++) {
        v1 -= ((v0 << 4) + k_low) ^ (v0 + sum) ^ ((v0 >> 5) + k_high);
        v0 -= ((v1 << 4) + k_low) ^ (v1 + sum) ^ ((v1 >> 5) + k_high);
        sum -= delta;
    }
    
    Buf1_ = v0;
    v2 = v1;
}

int main() {
    HMODULE hAdvapi = LoadLibraryA("advapi32.dll");
    if (!hAdvapi) {
        std::cout << "Lỗi load advapi32.dll" << std::endl;
        return 1;
    }

    // Lấy hàm RC4 và DES ENCRYPT (001) để đảo ngược lại DES DECRYPT (002)
    pSystemFunction032 sys032 = (pSystemFunction032)GetProcAddress(hAdvapi, "SystemFunction032");
    pSystemFunction001 sys001 = (pSystemFunction001)GetProcAddress(hAdvapi, "SystemFunction001");

    // 1. Nạp thẳng Buf2_ (Final Output) làm điểm bắt đầu
    uint64_t target_output = 0x6FDDFD0C016B085FULL;
    uint8_t data[8];
    std::memcpy(data, &target_output, 8); // Little Endian tự động map vào mảng byte

    // 2. Key
    uint8_t key[8] = { 0x31, 0xC0, 0x40, 0x41, 0x42, 0x43, 0x44, 0xC3 };

    USTRING data_str = { 8, 8, data };
    USTRING key_str = { 8, 8, key };

    uint32_t* buf32 = (uint32_t*)data;
    uint64_t* key64 = (uint64_t*)key;

    std::cout << "[*] Running REVERSE Pipeline on Target: 0x6FDDFD0C016B085F" << std::endl;
    std::cout << "[*] Hold tight..." << std::endl;

    // --- PIPELINE 9 BƯỚC ĐẢO NGƯỢC ---
    // Luồng xuôi: 032 -> 002 -> 032 -> TEA -> 002 -> 002 -> 002 -> 032 -> TEA
    // Lưu ý: sys032 (RC4) là đối xứng nên gọi lại nó, sys002 ngược lại thành sys001

    custom_tea_decrypt(buf32[0], buf32[1], *key64); // 9. Đảo TEA
    sys032(&data_str, &key_str);                    // 8. Đảo 032
    sys001(data, key, data);                        // 7. Đảo 002 (Bằng 001)
    sys001(data, key, data);                        // 6. Đảo 002
    sys001(data, key, data);                        // 5. Đảo 002
    custom_tea_decrypt(buf32[0], buf32[1], *key64); // 4. Đảo TEA
    sys032(&data_str, &key_str);                    // 3. Đảo 032
    sys001(data, key, data);                        // 2. Đảo 002
    sys032(&data_str, &key_str);                    // 1. Đảo 032

    std::cout << "---------------------------------------" << std::endl;
    std::cout << "[+] FLAG/INPUT GỐC ĐÃ ĐƯỢC TÌM THẤY:" << std::endl;
    std::cout << " -> Dạng TEXT ASCII : ";
    for (int i = 0; i < 8; i++) {
        std::cout << (char)data[i];
    }
    std::cout << std::endl;

    std::cout << " -> Dạng HEX        : ";
    for (int i = 0; i < 8; i++) printf("%02X ", data[i]);
    std::cout << std::endl;

    return 0;
}
 // flag  = congrats
```

# NoHarmAtAll
![image](https://hackmd.io/_uploads/Sy0fbI1Cbe.png)
đề cho 1 file `msi`, sử dụng 7-zip ta có file sau ![image](https://hackmd.io/_uploads/HJCNbUy0Zg.png)
Lấy nó ra và ném vào ida để phân tích.
![image](https://hackmd.io/_uploads/H18pSL10-e.png)
Chương trình có bị obfuscate với việc gọi các hàm và byte trả về các số, không có nhiều ý nghĩa .
Đầu tiên chương trình load các thư viện và api để tạo process ở mức thấp.
![image](https://hackmd.io/_uploads/ryODI81C-g.png)
![image](https://hackmd.io/_uploads/HkL_LUyAbl.png)
![image](https://hackmd.io/_uploads/r11KLLy0Zx.png)
![image](https://hackmd.io/_uploads/Hy7K881A-g.png)
Tiếp đến tải và giải mã 1 file.
![image](https://hackmd.io/_uploads/rytNK9JRWl.png)
![image](https://hackmd.io/_uploads/r1bBYqJRZx.png)
![image](https://hackmd.io/_uploads/HJtrt5yAWg.png)
![image](https://hackmd.io/_uploads/B1ugfjyR-l.png)
![image](https://hackmd.io/_uploads/r1k3l2JCZl.png)
![image](https://hackmd.io/_uploads/BkvrvikCZe.png)
Vì trên mỗi máy khác nhau thì sẽ có số seri number khác nhau, số seri này còn được mang đi làm key rc4 nên có thể hiểu rằng chương trình này chỉ có thể chạy trên 1 máy nhất định => để lấy được file này , ta cần brute-force 3 byte này , dùng CFF lấy resource 0x65.
## Scirpt lấy file

```cpp=
#include <windows.h>
#include <wincrypt.h>
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#pragma comment(lib, "crypt32.lib")

static int read_file(const char *path, unsigned char **out, DWORD *out_size) {
    FILE *f = fopen(path, "rb");
    if (!f) return 0;

    fseek(f, 0, SEEK_END);
    long sz = ftell(f);
    fseek(f, 0, SEEK_SET);

    unsigned char *buf = malloc(sz);
    fread(buf, 1, sz, f);
    fclose(f);

    *out = buf;
    *out_size = (DWORD)sz;
    return 1;
}

static int write_file(const char *path, const unsigned char *buf, DWORD size) {
    FILE *f = fopen(path, "wb");
    if (!f) return 0;
    fwrite(buf, 1, size, f);
    fclose(f);
    return 1;
}

static int b64_decode(const unsigned char *raw, DWORD raw_size, unsigned char **out, DWORD *out_size) {
    DWORD need = 0;

    if (!CryptStringToBinaryA(
        (LPCSTR)raw,
        raw_size,
        CRYPT_STRING_BASE64,
        NULL,
        &need,
        NULL,
        NULL
    )) {
        printf("[-] b64 size failed: %lu\n", GetLastError());
        return 0;
    }

    unsigned char *buf = malloc(need);

    if (!CryptStringToBinaryA(
        (LPCSTR)raw,
        raw_size,
        CRYPT_STRING_BASE64,
        buf,
        &need,
        NULL,
        NULL
    )) {
        printf("[-] b64 decode failed: %lu\n", GetLastError());
        free(buf);
        return 0;
    }

    *out = buf;
    *out_size = need;
    return 1;
}

static void make_key(uint32_t serial24, unsigned char key[4]) {
    key[0] = 0x00;
    key[1] = (serial24 >> 16) & 0xff;
    key[2] = (serial24 >> 8) & 0xff;
    key[3] = serial24 & 0xff;
}

static void rc4_ksa(unsigned char S[256], const unsigned char key[4]) {
    for (int i = 0; i < 256; i++) {
        S[i] = (unsigned char)i;
    }

    unsigned char j = 0;

    for (int i = 0; i < 256; i++) {
        j = (unsigned char)(j + S[i] + key[i & 3]);

        unsigned char t = S[i];
        S[i] = S[j];
        S[j] = t;
    }
}

static int rc4_check_mz(const unsigned char *enc, const unsigned char key[4]) {
    unsigned char S[256];
    rc4_ksa(S, key);

    unsigned char i = 0;
    unsigned char j = 0;
    unsigned char out[2];

    for (int k = 0; k < 2; k++) {
        i = (unsigned char)(i + 1);
        j = (unsigned char)(j + S[i]);

        unsigned char t = S[i];
        S[i] = S[j];
        S[j] = t;

        unsigned char ks = S[(unsigned char)(S[i] + S[j])];
        out[k] = enc[k] ^ ks;
    }

    return out[0] == 'M' && out[1] == 'Z';
}

static void rc4_full(const unsigned char *enc, unsigned char *dec, DWORD len, const unsigned char key[4]) {
    unsigned char S[256];
    rc4_ksa(S, key);

    unsigned char i = 0;
    unsigned char j = 0;

    for (DWORD k = 0; k < len; k++) {
        i = (unsigned char)(i + 1);
        j = (unsigned char)(j + S[i]);

        unsigned char t = S[i];
        S[i] = S[j];
        S[j] = t;

        unsigned char ks = S[(unsigned char)(S[i] + S[j])];
        dec[k] = enc[k] ^ ks;
    }
}

static int is_valid_pe(const unsigned char *buf, DWORD len) {
    if (len < 0x100) return 0;
    if (buf[0] != 'M' || buf[1] != 'Z') return 0;

    uint32_t e_lfanew = *(uint32_t *)(buf + 0x3c);

    if (e_lfanew < 0x40 || e_lfanew > 0x2000) return 0;
    if (e_lfanew + 0x108 > len) return 0;

    if (memcmp(buf + e_lfanew, "PE\0\0", 4) != 0) return 0;

    uint16_t machine = *(uint16_t *)(buf + e_lfanew + 4);
    if (machine != 0x14c && machine != 0x8664) return 0;

    uint16_t magic = *(uint16_t *)(buf + e_lfanew + 0x18);
    if (magic != 0x10b && magic != 0x20b) return 0;

    return 1;
}

int main() {
    unsigned char *raw = NULL;
    unsigned char *enc = NULL;
    unsigned char *dec = NULL;

    DWORD raw_size = 0;
    DWORD enc_size = 0;

    if (!read_file("res_65.bin", &raw, &raw_size)) {
        printf("[-] cannot read res_65.bin\n");
        return 1;
    }

    if (!b64_decode(raw, raw_size, &enc, &enc_size)) {
        free(raw);
        return 1;
    }

    free(raw);

    dec = malloc(enc_size);

    printf("[+] decoded size: %lu\n", enc_size);
    printf("[+] bruteforcing...\n");

    int mz_count = 0;

    for (uint32_t serial24 = 0; serial24 <= 0xFFFFFF; serial24++) {
        unsigned char key[4];
        make_key(serial24, key);

        if (!rc4_check_mz(enc, key)) {
            continue;
        }

        mz_count++;

        rc4_full(enc, dec, enc_size, key);

        uint32_t e_lfanew = 0;
        if (enc_size >= 0x40) {
            e_lfanew = *(uint32_t *)(dec + 0x3c);
        }

        printf(
            "[MZ] serial24=%06X key=%02X %02X %02X %02X e_lfanew=%08X\n",
            serial24,
            key[0], key[1], key[2], key[3],
            e_lfanew
        );

        if (is_valid_pe(dec, enc_size)) {
            printf("\n[+] VALID PE FOUND\n");
            printf("[+] serial24 = %06X\n", serial24);
            printf("[+] key      = %02X %02X %02X %02X\n",
                key[0], key[1], key[2], key[3]);

            write_file("payload_found.exe", dec, enc_size);
            printf("[+] dumped payload_found.exe\n");

            free(enc);
            free(dec);
            return 0;
        }

        if (serial24 == 0xFFFFFF) {
            break;
        }
    }

    printf("[-] no valid PE found\n");
    printf("[*] MZ candidates = %d\n", mz_count);

    free(enc);
    free(dec);
    return 0;
}
```
![image](https://hackmd.io/_uploads/B1-WvLeRZx.png)
Sau khi có được file payload, ta phân tích tiếp.
![image](https://hackmd.io/_uploads/rJJQiKg0Zx.png)
Chương trình bị pack bằng upx, giải nén rồi phân tích tiếp.
CHương trình resolve các api sau để phục vụ cho việc tải 1 driver
![image](https://hackmd.io/_uploads/HJwIDIl0Zx.png)
![image](https://hackmd.io/_uploads/HygDv8eCbg.png)
![image](https://hackmd.io/_uploads/H1OvvIeRbx.png)
![image](https://hackmd.io/_uploads/B16wwIx0Wx.png)
![image](https://hackmd.io/_uploads/Sy7OP8eCWe.png)
![image](https://hackmd.io/_uploads/S1juwIeAbx.png)
![image](https://hackmd.io/_uploads/HJZFwUeCWe.png)
![image](https://hackmd.io/_uploads/rk3gGteCZg.png)
hàm `sub_140001520`
![image](https://hackmd.io/_uploads/H1DVQKxAWg.png)
![image](https://hackmd.io/_uploads/Hk4F7KlRZe.png)
Hàm `sub_140001340` có tác dụng như 1 `GetProcAddress`, nó nhận `base address của DLL(kernel32)` và ` tên api vừa resolve bên trên`  
![image](https://hackmd.io/_uploads/rJXy4FxCbx.png)
![image](https://hackmd.io/_uploads/ByDVStxAbl.png)
- OpenSCManagerA : mở Service Control Manager.
- CreateServiceA : Tạo Service mới.
- StartServiceA: start service.
- CloseServiceHandle : đóng handle của service hoặc SCM.
- OpenServiceA : mở service đã tồn tại.
Sau khi gọi xong, nếu thành công sẽ gọi `sub_140001050`.

Hàm này sẽ là hàm tải driver bằng các load resource rồi decrypt rc4 với key là `PBVM`.
![image](https://hackmd.io/_uploads/rJWyDFl0-l.png)
Dump tiếp resource và giải mã tiếp.
```python=
# decrypt_resource.py
# Usage:
#   python decrypt_resource.py hihihaha.bin updater.sys

import sys
import struct
from pathlib import Path


def rc4_crypt(data: bytes, key: bytes) -> bytes:
    # v13[0..255] = S
    S = list(range(256))

    # v13[256..511] = repeated key
    K = [key[i % len(key)] for i in range(256)]

    # KSA
    j = 0
    for i in range(256):
        j = (K[i] + S[i] + j) % 256
        S[i], S[j] = S[j], S[i]

    # PRGA
    out = bytearray(data)
    i = 0
    j = 0

    for k in range(len(out)):
        i = (i + 1) % 256
        j = (S[i] + j) % 256

        S[i], S[j] = S[j], S[i]

        rnd = S[(S[j] + S[i]) % 256]
        out[k] ^= rnd

    return bytes(out)


def is_pe(buf: bytes) -> bool:
    if len(buf) < 0x40:
        return False

    if buf[:2] != b"MZ":
        return False

    e_lfanew = struct.unpack_from("<I", buf, 0x3C)[0]

    if e_lfanew + 4 > len(buf):
        return False

    return buf[e_lfanew:e_lfanew + 4] == b"PE\x00\x00"


def print_pe_info(buf: bytes):
    e_lfanew = struct.unpack_from("<I", buf, 0x3C)[0]
    machine = struct.unpack_from("<H", buf, e_lfanew + 4)[0]
    number_of_sections = struct.unpack_from("<H", buf, e_lfanew + 6)[0]

    print("[+] PE detected")
    print(f"    e_lfanew          = 0x{e_lfanew:X}")
    print(f"    Machine           = 0x{machine:04X}")
    print(f"    NumberOfSections  = {number_of_sections}")

    if machine == 0x8664:
        print("    Arch              = x64")
    elif machine == 0x14C:
        print("    Arch              = x86")
    else:
        print("    Arch              = unknown")


def main():
    if len(sys.argv) != 3:
        print("Usage: python decrypt_resource.py hihihaha.bin updater.sys")
        return

    in_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2])

    key = b"PBVM"

    enc = in_path.read_bytes()
    dec = rc4_crypt(enc, key)

    out_path.write_bytes(dec)

    print(f"[+] Input  : {in_path}")
    print(f"[+] Output : {out_path}")
    print(f"[+] Size   : {len(dec)} bytes")
    print(f"[+] Key    : {key!r}")
    print(f"[+] Head   : {dec[:16].hex(' ').upper()}")

    if is_pe(dec):
        print_pe_info(dec)
    else:
        print("[-] Output chưa phải PE hợp lệ.")
        print("    Check lại dump resource hoặc offset dump.")


if __name__ == "__main__":
    main()
```
sau khi dump ta được 1 file driver.sys
Ta có hàm khởi tạo driver sau.
![image](https://hackmd.io/_uploads/rkDWPlWRZx.png)
Hàm này đăng kí 1 registry callback.
Hàm Function: 
![image](https://hackmd.io/_uploads/HyJOdebA-e.png)
Nó được Windows gọi mỗi khi có thao tác registry. Trong bài này, callback đang bắt thao tác ghi value vào registry để kiểm tra flag.
Driver chờ người dùng ghi registry vào: `HKLM\SOFTWARE\KCSC`, với `value_name` : `INPUT_FLAG`
Driver này sử dụng các cấu trúc `UNICODE_STRING`, Trong Windows Kernel, `UNICODE_STRING` lưu trữ chuỗi dưới dạng UTF-16LE
Khi thỏa mãn , nó sẽ gọi `sub_140001250`.
Theo ngữ cảnh callback registry, Hàm này gọi với các tham số:
```
Data      = buffer dữ liệu registry value
DataSize  = kích thước dữ liệu
Type      = kiểu registry value
```
![image](https://hackmd.io/_uploads/SJIP6l-0bx.png)
đoạn này kiểm tra:
```
a3 == 1              → REG_SZ
i_1 != NULL          → có data
n2 chẵn              → UTF-16 hợp lệ ( vì mỗi WCHAR luôn chiếm 2 bytes)
n2 == 0x1C4          → 452 bytes
i_1[225] == 0        → ký tự cuối là null terminator
```

Vì input là UTF-16
```
452 bytes = 226 WCHAR
          = 225 ký tự + null terminator
```
Vậy flag dài 225 kí tự, tất cả đều phải thuộc khoảng ASCII.
Script
```python=
import os
import struct
import sys

DRIVER_FILE = "driver.sys"

if not os.path.exists(DRIVER_FILE):
    if os.path.exists("driver(1).sys"):
        DRIVER_FILE = "driver(1).sys"
    else:
        print("[-] Không tìm thấy driver.sys hoặc driver(1).sys")
        sys.exit(1)

FLAG_LEN = 0xE1
TABLE_RVA = 0x2500
TARGET_RVA = 0x2510

KNOWN_PREFIX = b"KCSC{"


def ror8(x, r):
    x &= 0xFF
    return ((x >> r) | ((x << (8 - r)) & 0xFF)) & 0xFF


def rva_to_offset(data, rva):
    e_lfanew = struct.unpack_from("<I", data, 0x3C)[0]

    coff = e_lfanew + 4
    num_sections = struct.unpack_from("<H", data, coff + 2)[0]
    opt_size = struct.unpack_from("<H", data, coff + 16)[0]

    sec_off = coff + 20 + opt_size

    for i in range(num_sections):
        off = sec_off + i * 40

        virtual_size = struct.unpack_from("<I", data, off + 8)[0]
        virtual_addr = struct.unpack_from("<I", data, off + 12)[0]
        raw_size = struct.unpack_from("<I", data, off + 16)[0]
        raw_ptr = struct.unpack_from("<I", data, off + 20)[0]

        size = max(virtual_size, raw_size)

        if virtual_addr <= rva < virtual_addr + size:
            return raw_ptr + (rva - virtual_addr)

    raise Exception(f"RVA not found: {rva:X}")


def mix_one(v9, pos, j, ch, table, target):
    if j == 0:
        prev = (pos + 90) & 0xFF
    else:
        prev = target[j - 1]

    v12 = (
        ch
        ^ table[(j + pos + 2 * j) & 7]
        ^ ((7 * pos + 11 * j) & 0xFF)
    ) & 0xFF

    v9 = (v9 + prev + v12) & 0xFF

    for k in range(0xC0):
        v13 = prev ^ k
        v14 = (29 * k) & 0xFF
        v15 = (k + 99) & 0xFF

        val = (
            v12
            + 7 * j
            + 13 * pos
            + v14
            + v13
            + v9
        ) & 0xFF

        v9 = ((j + v15) & 0xFF) ^ ror8(val, 7)
        v9 &= 0xFF

    return v9


def calc_output_byte(pos, prefix, ch, table, target, states):
    v9 = (states[pos] ^ ((61 * pos + 31) & 0xFF)) & 0xFF

    for j in range(pos):
        v9 = mix_one(v9, pos, j, prefix[j], table, target)

    v9 = mix_one(v9, pos, pos, ch, table, target)

    return table[(pos & 7) + 8] ^ v9


def build_states(target):
    states = [0] * (FLAG_LEN + 1)
    states[0] = 0xA7

    for pos in range(FLAG_LEN):
        states[pos + 1] = (states[pos] + pos + target[pos]) & 0xFF

    return states


def build_charset(pos):
    if pos < len(KNOWN_PREFIX):
        return [KNOWN_PREFIX[pos]]

    if pos == FLAG_LEN - 1:
        return [ord("}")]

    # Ưu tiên theo dạng flag CTF.
    # Đặc biệt đặt '_' trước chữ thường để tránh lỗi chọn 'l' thay vì '_'.
    priority = (
        "_"
        "0123456789"
        "abcdefghijklmnopqrstuvwxyz"
        "-.! "
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    )

    result = []

    for c in priority:
        b = ord(c)

        if b not in result:
            result.append(b)

    for b in range(0x20, 0x7F):
        if b not in result:
            result.append(b)

    # Không cho xuất hiện { giữa flag, và } chỉ ở cuối.
    result = [x for x in result if x not in (ord("{"), ord("}"))]

    return result


def raw_candidates(pos, prefix, table, target, states):
    result = []

    for ch in build_charset(pos):
        b = calc_output_byte(pos, prefix, ch, table, target, states)

        if b == target[pos]:
            result.append(ch)

    return result


def solve(table, target):
    states = build_states(target)
    prefix = []

    sys.setrecursionlimit(10000)

    def dfs(pos):
        if pos == FLAG_LEN:
            return bytes(prefix)

        candidates = raw_candidates(pos, prefix, table, target, states)

        if not candidates:
            return None

        # Lookahead: nếu chọn candidate này mà vị trí sau không có candidate
        # thì loại luôn. Cái này sửa lỗi pos 19 chọn nhầm 'l'.
        filtered = []

        for ch in candidates:
            prefix.append(ch)

            if pos + 1 >= FLAG_LEN:
                ok = True
            else:
                nxt = raw_candidates(pos + 1, prefix, table, target, states)
                ok = len(nxt) > 0

            prefix.pop()

            if ok:
                filtered.append(ch)

        if filtered:
            candidates = filtered

        print(
            f"[{pos:03}] prefix={bytes(prefix).decode(errors='replace')!r} "
            f"candidates={[chr(x) for x in candidates]}"
        )

        for ch in candidates:
            prefix.append(ch)

            ans = dfs(pos + 1)
            if ans is not None:
                return ans

            prefix.pop()

        return None

    return dfs(0)


def main():
    with open(DRIVER_FILE, "rb") as f:
        data = f.read()

    table_off = rva_to_offset(data, TABLE_RVA)
    target_off = rva_to_offset(data, TARGET_RVA)

    table = data[table_off:table_off + 16]
    target = data[target_off:target_off + FLAG_LEN]

    print(f"[+] Driver file : {DRIVER_FILE}")
    print(f"[+] Table offset: 0x{table_off:X}")
    print(f"[+] Target off  : 0x{target_off:X}")
    print(f"[+] Table       : {table.hex(' ').upper()}")
    print("[+] Solving...")

    flag = solve(table, target)

    if flag is None:
        print("[-] Không tìm được flag")
        return

    print("\n[+] FLAG:")
    print(flag.decode("ascii"))
    print("[+] Length:", len(flag))


if __name__ == "__main__":
    main()
```
![image](https://hackmd.io/_uploads/H1GgFWb0be.png)
flag : `KCSC{w3lc0m3_y0u_t0_th1s_k3rn3l_l4nd_cha11eng3.I_h0p3_th3_fl49_15_n07_t00_l0ng_s0_that_y0u_can_bru7e-forc3_it.L00k_back_and_s33_1f_y0u_learnt_proc3ss_gh0s71n9_and_dr1v3r_r3v3rsing.C0ngratulati0ns_and_w1sh_y0u_a11_th3_b3st!!!}`

## Process ghosting
Trong chương trình đầu, nó sử dụng kỹ thuật `process ghosting`, nó không chạy payload bằng `CreateProcess`, cũng không inject vào process có sẵn. Nó tạo một `image section` từ một file đã bị đánh dấu xóa, rồi tạo process trực tiếp từ section đó.
Cụ thể
![image](https://hackmd.io/_uploads/HkXOy9eC-l.png)
Tạo đường dẫn .
Sau đó mở file.
![image](https://hackmd.io/_uploads/SyCbfceCZl.png)
File này chỉ là nơi trung gian để tạo image section.
![image](https://hackmd.io/_uploads/BygTmogRWg.png)
- file bị đưa vào trạng thái `delete-pending`. Khi handle cuối cùng tới file bị đóng, file sẽ biến mất khỏi `filesystem`.

![image](https://hackmd.io/_uploads/BkUx8sgCbl.png)
Sau khi đánh dấu xóa, nó vẫn ghi payload vào file.
Tức là `payload PE → %TEMP%\system_cache.tmp`.
![image](https://hackmd.io/_uploads/SyNOUjeAbl.png)
Trong đó:
- `0x1000000 = SEC_IMAGE` : bảo kernel map file này như một executable image, tức giống cách Windows loader map file .exe.

Lúc này file tạm `delete-pending` nhưng `image section` đã được tạo thành công.
Tiếp đến nó tạo process bằng `NtCreateProcessEx`
![image](https://hackmd.io/_uploads/ryavOoxAbl.png)
- Process không được tạo từ path .exe bình thường
- Process được tạo trực tiếp từ `image section`
- Image section lại được tạo từ `file delete-pending`

![image](https://hackmd.io/_uploads/rkODqixR-e.png)
Lấy thông tin của process.
![image](https://hackmd.io/_uploads/Bykd2sxAWx.png)
Nó tạo command line / image path giả.
![image](https://hackmd.io/_uploads/HygVTolCWx.png)
![image](https://hackmd.io/_uploads/HyMrNax0Wg.png)
Đoạn này sẽ cấp phát vùng nhớ cho process.
Sửa thông tin process để khi nhìn bằng tool, process có thể hiện tên/path/commandline giả.
![image](https://hackmd.io/_uploads/H1E4r6l0Ze.png)
Hàm `NtCreateProcessEx` chỉ khởi tạo `Process Object` (bao gồm EPROCESS, bộ nhớ ảo, PEB), nó không tạo bất kỳ luồng (thread) nào. Để payload thực sự chạy, chương trình bắt buộc phải gọi `NtCreateThreadEx` trỏ tới `Entry Point` của module đã được ánh xạ, sau đó hệ thống mới bắt đầu thực thi payload.
Bước cuối là dọn handle.
![image](https://hackmd.io/_uploads/rkNScagRZx.png)
![image](https://hackmd.io/_uploads/B1Kr5alRZg.png)
Sau khi tạo `process` bằng `NtCreateProcessEx` và tạo thread bằng `NtCreateThreadEx`, loader không cần giữ các handle này nữa nên gọi CloseHandle để đóng:

- `hObject[0]`: handle của thread được tạo bởi NtCreateThreadEx.
- `ProcessHandle`: handle của process được tạo bởi `NtCreateProcessEx`.
- `SectionHandle`: handle của image section `SEC_IMAGE`.
- `v4_1`: `buffer local` chứa payload PE đã decrypt, được giải phóng bằng VirtualFree.

Đây là kỹ thuật thao tác bộ nhớ lợi dụng vòng đời khởi tạo tiến trình của Windows. Thay vì tạo tiến trình trực tiếp từ một tập tin, hệ thống sẽ ánh xạ  một tập tin tạm thời vào một vùng nhớ đệm . Ngay sau khi vùng nhớ đệm được tạo thành công, tập tin vật lý trên ổ cứng sẽ bị xóa bỏ. Cuối cùng, tiến trình mới được khởi tạo và thực thi trực tiếp từ vùng nhớ đệm này. Kết quả là mã lệnh vẫn được thực thi trên RAM, nhưng hoàn toàn mất liên kết  với bất kỳ tập tin nào trên ổ đĩa.
# lmaoware
![image](https://hackmd.io/_uploads/H1bwlAgC-e.png)
Bài cho 1 con malware , là 1 trình set-up,  tiếng nga :skull: 
![image](https://hackmd.io/_uploads/Bkw2lAxCZl.png)
Đây là chương trình CPUID HWMonitor.
Load vào ida nhưng `HWiNFO_Monitor_Setup.exe` không có gì lạ, thử dùng innounp.exe để extract nhưng bị lỗi 
![image](https://hackmd.io/_uploads/SkDHNkb0-x.png)
Chạy cái set-up kia , ta có các file sau, cái cần phân tích là `CRYPTBASE.dll`. 
![Screenshot 2026-04-30 211722](https://hackmd.io/_uploads/ByCRVJ-R-g.png)
![image](https://hackmd.io/_uploads/SydgH1ZC-g.png)
![image](https://hackmd.io/_uploads/ryvZH1-RWx.png)
Cái dll giả  này sẽ load DLL `CRYPTBASE.dll` thật từ `System32` (DLL Sideloading), Windows có 1 đặc điểm thường thấy là nó sẽ tải các dll từ thư mục của chính ứng dụng trước khi kiểm tra thư mục hệ thống , do đó đặt cái dll độc hại này cạnh ứng dụng chính, windows sẽ load cái dll độc hại này trước.
Trọng tâm sẽ là cái `StartAddress`
![image](https://hackmd.io/_uploads/r12L-fZ0Ze.png)
Load hàm `sub_18000112D`.
![image](https://hackmd.io/_uploads/BydpEzWR-x.png)
Đoạn này sẽ khởi tạo vùng nhớ và các giá trị cho các thanh ghi xmm.
![image](https://hackmd.io/_uploads/HJRZHz-C-l.png)
![image](https://hackmd.io/_uploads/B1G6jCbR-g.png)

Sau đó chương trình tạo 1 vòng lặp để tìm và decode shellcode bằng các thanh ghi xmm.
 
Shell code được nhận dạng qua chuỗi `fc:48:83:e4:f0:e8` , phần mở đầu của 1 shellcode x64 trên windows ( Cobalt Strike x64 Beacon), trong đó:
- `fc`: cld (Clear Direction Flag). Đảm bảo các lệnh xử lý chuỗi (string instructions) di chuyển theo hướng tăng.
- `48 83 E4 F0`: and rsp, 0FFFFFFFFFFFFFFF0h. Căn chỉnh ngăn xếp (stack) 16-byte, đây là yêu cầu chuẩn của Windows x64 ABI.
- `E8 C8 00 00 00`: call .... Lệnh call này thường được dùng để nhảy đến một thủ tục lấy địa chỉ IP hiện tại (để tìm địa chỉ của shellcode trong bộ nhớ).
 
Sau đó, malware tìm chuỗi marker mặc định từ shell code.
![image](https://hackmd.io/_uploads/ryZHhgfAbe.png)
![image](https://hackmd.io/_uploads/rkHxEbMR-l.png)
![image](https://hackmd.io/_uploads/BkfZE-fRbg.png)
Sau khi tìm thấy marker, lệnh qmemcpy được gọi để ghi đè chuỗi cấu hình C2 thực tế `{\"tag\":\"tbs\",\"referrer\":\"hwmonitor\",\"callback\":\"https://welcome.supp0v3.com/d/callback\"}`.  
Ta sẽ debug để lấy được shellcode đó.
Load vào ida file `HWMonitor.exe`, chọn suspend on library load/unload 
![image](https://hackmd.io/_uploads/SkR3tQzA-l.png)
F9 cho đến khi đến `CRYPTBASE.DLL`
![image](https://hackmd.io/_uploads/BkCximMCWg.png)
vào tab module , nhảy đến dll này.
![image](https://hackmd.io/_uploads/ryIQimzCbl.png)
![image](https://hackmd.io/_uploads/ryddjQfCZx.png)
đặt breakpoint tại đây, do nó là nơi chuẩn bị thực thi shellcode.
![image](https://hackmd.io/_uploads/H13KsQGCbg.png)
Chú ý để dump được shellcode, ta sẽ xem Virtual alloc nó cấp phát bộ nhớ ở đâu ở thanh ghi RAX.
```python=
import ida_bytes
import os

# Địa chỉ bắt đầu của vùng nhớ chứa shellcode (từ thanh ghi RAX của bạn)
start_ea = 0x0000000002330000

# Kích thước vùng nhớ đã được cấp phát (0x57E58 bytes)
size = 0x57E58

# Lưu ở thư mục Public để tránh lỗi permission denied
file_path = r"C:\Users\Public\payload_dumped.bin"

try:
    # Lấy dữ liệu dạng thô (raw bytes) từ bộ nhớ
    data = ida_bytes.get_bytes(start_ea, size)
    
    if data:
        # Mở file với quyền write-binary và ghi dữ liệu
        with open(file_path, "wb") as f:
            f.write(data)
        print(f"[+] Dump thành công! Đã ghi {hex(size)} bytes từ địa chỉ {hex(start_ea)} vào file: {file_path}")
    else:
        print(f"[-] Lỗi: Không thể đọc dữ liệu tại địa chỉ {hex(start_ea)}. Đảm bảo debugger đang tạm dừng và vùng nhớ hợp lệ.")
except Exception as e:
    print(f"[-] Có lỗi xảy ra trong quá trình dump: {str(e)}")
```
Sau khi dump ta có:
![image](https://hackmd.io/_uploads/ry84hmf0bx.png)
Phần đầu là shellcode stub và 1 file pe, cắt phần shellcode đi , và lấy pe file ra thì nó là 1 dll
![image](https://hackmd.io/_uploads/r1MlzNGRZg.png)
Đến đây thì ta sẽ có thể debug tiếp trong `HWMonitor.exe`, nhưng không hiểu sao ida không debug tiếp được được nên em sẽ viết 1 chương trình `.exe` để load cái dll này vào.
```cpp=
#include <windows.h>
#include <stdio.h>

typedef void (__stdcall *RUN_FUNC)(void);

int main()
{
    HMODULE h = LoadLibraryA("K:\\RE_CTF\\TEST\\payload_extracted_1.dll");
    if (!h)
    {
        printf("LoadLibrary failed: %lu\n", GetLastError());
        return 1;
    }

    RUN_FUNC run = (RUN_FUNC)GetProcAddress(h, "run");
    if (!run)
    {
        printf("GetProcAddress(run) failed: %lu\n", GetLastError());
        return 1;
    }

    printf("calling run...\n");
    run();

    return 0;
}
```
![image](https://hackmd.io/_uploads/BkX4gHG0be.png)
file này sẽ giải mã XTEA data từ 1 vùng dữ liệu và giải nén nó.
![image](https://hackmd.io/_uploads/ryp2lHzCbl.png)
![image](https://hackmd.io/_uploads/S15aerzC-l.png)
dump ra tiếp thì nó là 1 file dll , tiếp tục viết 1 chương trình `.exe` nữa.
Tiếp tục dump ra.
![image](https://hackmd.io/_uploads/BJAWbHGA-e.png)
![image](https://hackmd.io/_uploads/rysGZHMA-l.png)
Lại là 1 file dll
![image](https://hackmd.io/_uploads/B1DCMBzC-l.png)
Lần này cũng tương tự pattern 2 lần trước, hoạt động như 1 reflective dll , nó lại dump ra tiếp lại được 1 dll :)

![image](https://hackmd.io/_uploads/r13N7SM0Ze.png)
![image](https://hackmd.io/_uploads/SkhGNquRbe.png)
Chương trình không gọi api theo cách thông thường mà sử dụng api_resolve
![image](https://hackmd.io/_uploads/BybE4q_0-g.png)
![image](https://hackmd.io/_uploads/BJGm-ju0be.png)
Phân tích `sub_7FFA75E5C6DC` trước.
Trong hàm này , nó sẽ load config và parse nó ra vào các `qword`
![image](https://hackmd.io/_uploads/ry7husdAWx.png)
Anti-debug 
![image](https://hackmd.io/_uploads/rJyuisd0-x.png)
Sau đó sử dụng
![image](https://hackmd.io/_uploads/BJVlHnO0bl.png)
 `DNS-over-HTTPS resolution`:`GET https://1.1.1.1/dns-query?name=welcome.supp0v3.com&type=A`
![image](https://hackmd.io/_uploads/rkaPxnuCWx.png)
Lúc này malware chuẩn bị gửi POST tới callback url cùng config lên nhưng vì resolve DoH thất bại nên không gửi được, đọc doc thì sau khi kết nối đến C2 thì C2 gửi ` backdoor payload`    ![image](https://hackmd.io/_uploads/SkRhEhdCbg.png)
Còn các đoạn ở dưới có vẻ là thực hiện xử lí payload mà malware nhận từ C2.
Tạm bỏ qua.
Sau 1 hồi tìm trong chương trình , ta đến hàm xử lí C2 sau
![image](https://hackmd.io/_uploads/BJJNjhdRWg.png)
Nó ở ngay sau cái nhận payload kia.
Trong hàm `load_C2` này , nó sẽ tạo struct  72 bytes  chứa C2 context.
![image](https://hackmd.io/_uploads/HkyUZpu0Ze.png)
Tiếp theo khởi tạo  cấu hình mạng cho C2, chương trình giấu chuỗi bằng XOR. 
![Screenshot 2026-05-06 204943](https://hackmd.io/_uploads/rkpkdTuAZg.png)
![Screenshot 2026-05-06 204948](https://hackmd.io/_uploads/r1WJuTdCZe.png)
Giải ra ta có 2 cấu hình mạng, đây cũng là flag. 
## ref
https://www.esentire.com/blog/stx-rat-a-new-rat-in-2026-with-infostealer-capabilities
https://gist.github.com/N3mes1s/b5b0b96782b9f832819d2db7c6684f84#44-stage-2---c2-callback-and-payload-delivery
# Vmmb
Bài là 1 bài blackbox VM, chỉ cho nc 
![image](https://hackmd.io/_uploads/Bygr59ECZg.png)
Đầu tiên ta cần brute force các opcode mà chương trình nhận
Script:
```python=
from pwn import *

HOST = "67.223.119.69"
PORT = 3644
context.log_level = "error"

valid = []

for i in range(256):
    payload = bytes([i]) + b"\n"

    io = remote(HOST, PORT, timeout=3)
    io.send(payload)
    out = io.recvrepeat(timeout=2)
    io.close()

    text = out.decode(errors="replace")

    if "Unknown opcode" not in text:
        valid.append(i)
        print("=" * 40)
        print(f"byte = {i} / 0x{i:02x} repr={payload!r}")
        print(text[:1000])

print("VALID:", [hex(x) for x in valid])
```
Ta có các byte hợp lệ sau: 
 `['0x0', '0x1', '0x2', '0x3', '0x4', '0x5', '0x6', '0x7', '0x8', '0x16', '0x36', '0x69', '0x7f', '0x81', '0x83', '0x94', '0xb0']`,
 Trong đó `0x36` là in ra VM debug info
![image](https://hackmd.io/_uploads/SkbtRhVCZg.png)
Tiếp theo ta cần biết được các opcode có tác dụng gì, để phân loại các lệnh cần tham số và không, ý tưởng là chạy opcode valid + debug để xem VM có thay đổi gì không
```python=
from pwn import *

HOST = "67.223.119.69"
PORT = 3644
context.log_level = "error"

DEBUG = 0x36

valid = [
    0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08,
    0x16, 0x69, 0x7f, 0x81, 0x83, 0x94, 0xb0
]

for op in valid:
    payload = bytes([op, DEBUG]) + b"\n"

    io = remote(HOST, PORT, timeout=3)
    io.send(payload)
    out = io.recvrepeat(timeout=2)
    io.close()

    text = out.decode(errors="replace")

    print("=" * 40)
    print(f"payload: {payload.hex()}  op=0x{op:02x}")
    print("debug_count:", text.count("VM DEBUG"))
    print("unknown_count:", text.count("Unknown opcode"))

    if text:
        print(text[:800])

```
Sau khi chạy, có opcode `0x08` là lệnh không cần tham số nhưng lại không thay đổi VM, đây có lẽ  là lệnh nop.
![image](https://hackmd.io/_uploads/SJMPD6NAZx.png)
và các opcode `0x00 0x01 0x02 0x03 0x04 0x05 0x06 0x07 0x16`
thì không hiện VM lên , không unknown
![image](https://hackmd.io/_uploads/SkpIdTERbx.png)
Đây có thể là lệnh cần operation và nó đã nuốt luôn cái `0x36` kia.
Tiếp theo ta sẽ xem các lệnh cần operation này là gì.
Ý tưởng của script là sẽ chạy opcode có 1 operand rồi debug opcode 0x36.
Nó sẽ test kiểu :
`[opcode cần test] [arg thử nghiệm] [0x36 debug] `
Trong đó phần arg thử nghiệm sẽ là `test_args = [0x00, 0x01, 0x02, 0x10, 0x41, 0xff]`
```
00, 01, 02  ; thử register index nhỏ
10          ; thử vượt range r0-r15
41          ; thử giá trị ASCII 'A'
ff          ; thử giá trị lớn
```

Script
```python=
from pwn import *
import time

HOST = "67.223.119.69"
PORT = 3644
context.log_level = "error"

DEBUG_OP = 0x36
target_ops = [0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x16]
test_args = [0x00, 0x01, 0x02, 0x10, 0x41, 0xff]

def raw_semantic_sweep():
    for op in target_ops:
        for arg in test_args:
            # Xây dựng payload: 1 byte opcode + 1 byte arg + 1 byte dump + \n
            payload = bytes([op, arg, DEBUG_OP]) + b"\n"

            try:
                io = remote(HOST, PORT, timeout=2)
                io.send(payload)
                # Tăng timeout để đảm bảo đọc đủ toàn bộ bảng Dump
                out = io.recvrepeat(timeout=1.5)
                io.close()

                text = out.decode(errors="replace")

                print("=" * 60)
                print(f"payload: {payload.hex()}  op=0x{op:02x} arg=0x{arg:02x}")
                
                # In ra toàn bộ output trả về từ VM
                if text:
                    print(text[:1000])
                else:
                    print("[Không có output - Lỗi I/O hoặc Socket bị đóng đột ngột]")

            except Exception as e:
                print(f"[Lỗi kết nối Socket]")
            
            # Tránh Rate Limiting
            time.sleep(0.05)

if __name__ == "__main__":
    raw_semantic_sweep()

```

Sau khi chạy srcipt ta biết.
## 0x01
-  `0x01` : PUSH.( đẩy 1 giá trị lên stack)
![image](https://hackmd.io/_uploads/SkQN0p4RWx.png)
`01 10 36 0a` là `push (0x1)` giá trị  `0x10` vào stack , rồi in ra VM, nên stack là `0x10` 

## 0x02
Sau khi biết được `0x01` là lệnh push , ta kiểm tra opcode `0x02` , opcode này không có ouput cho tất cả TH, Vậy có thể là 1 lệnh không cần thanh ghi, đây có thể là lệnh nuốt mất `0x36` hoặc làm VM dừng.
Khi chưa có dữ liệu trên stack , việc gửi các payload 02 01 36 không cho ta nhiều thông tin, vì nếu đây là lệnh pop thì stack đang rỗng nên có thể VM crash hoặc dừng.
Ta sẽ thử dùng lệnh đã biết push để có dữ liệu để xử lí :
```python=
01 99    ; push 0x99 vào stack
02 01    ; test opcode 0x02 với arg = 1
36       ; debug
```
khi gửi ta nhận được :
```
sp = 0x00
r1 = 0x0099
```
Trước khi gọi `0x02` , stack có giá trị `0x99`, sau khi gọi `0x02`, sp giảm từ 1 xuống 0, còn `r1` có `0x0099` => Đây là lệnh pop lấy giá trị của stack vào thanh ghi chỉ định.
## 0x03
`0x03` : , lệnh này hợp lệ khi đi cùng `0x00, 0x01, 0x02`,  đây là lệnh dùng các thanh ghi
```
03 00 36 -> sp=1, stack[0]=0x0000
03 01 36 -> sp=1, stack[0]=0x0000
03 02 36 -> sp=1, stack[0]=0x0000
```
Ta sẽ thử tương tự như `0x02`, set giá trị stack rồi gọi `0x03`
![image](https://hackmd.io/_uploads/Syx-gWSAZe.png)
Vậy ta thấy đây có thể là lệnh đẩy 1 giá trị từ thanh ghi vào stack, với `03 01`, vì thanh `r1` có giá trị là 0 nên stack cũng có giá trị 0.
Để test thêm  ta sẽ gửi payload `0x01 0x99 0x02 0x01 0x03 0x01 0x36`:  push `0x99` lên stack, `pop r1` : rút `0x99` lên thanh ghi r1, rồi gọi `0x03` với `0x01`.
![image](https://hackmd.io/_uploads/ByiRZ-BC-e.png)

Ta thấy sau lệnh pop thì stack = 0 ; sau khi `03 01` , thì stack lại có `0x0099` => Chứng minh được đây là lệnh `PUSH reg into stack` 

## 0x04
Opcode này hợp lệ khi arg là `0x01, 0x02`, có lẽ đây là 1 lệnh liên quan đến thanh ghi 
Sau khi đã biết 1 số opcode quan trọng , ta sẽ tạo 1 trạng thái để test các lệnh 
```
r1 = 0x22
stack[0] = 0x11
```
rồi gọi `0x04 0x01`
kết quả:
![image](https://hackmd.io/_uploads/r1n02PrR-x.png)
Có vẻ `0x04` là copy vào các thanh ghi.
Ta sẽ test thêm thanh ghi r2 để xác nhận
![image](https://hackmd.io/_uploads/ByaojFBAZl.png)
```
01 88    ; push 0x88
02 02    ; pop r2  => r2 = 0x0088, stack rỗng

01 11    ; push 0x11 => stack[0] = 0x0011

04 02    ; test opcode 0x04 với arg = 0x02

36       ; debug
```
Lúc này thanh ghi `r1` lại có giá trị `r2`
Ta test thêm:
```
01 aa    ; push 0xaa
02 01    ; pop r1 => r1 = 0x00aa

01 cc    ; push 0xcc
02 02    ; pop r2 => r2 = 0x00cc

01 bb    ; push 0xbb => stack[0] = 0x00bb

04 02    ; test opcode 0x04 với arg = 0x02
36       ; debug
```
![image](https://hackmd.io/_uploads/rJoOcsSAbl.png)
Lúc này thanh ghi `r1 = 0x00ee = 0xaa | 0xcc` 
=> Đây là lệnh  `or r[n-1] , r[n]`

## 0x05
Chạy tương tự như `0x04` xem thử.
```
01 aa    ; push 0xaa
02 01    ; pop r1  => r1 = 0x00aa

01 bb    ; push 0xbb
02 02    ; pop r2  => r2 = 0x00bb

05 02    ; test opcode 0x05 với arg = 0x02
36       ; debug
```
![Screenshot 2026-05-04 102142](https://hackmd.io/_uploads/SkqQb5BRbl.png)
Ta thấy thanh ghi r2 vẫn là `0xbb`, còn thanh ghi `r1 = 0x11 = 0xaa xor 0xbb` , vậy đây là có vẻ là `xor reg[n], reg[n-1]`, test thêm 1 số TH có stack.
```
01 aa    ; push 0xaa
02 01    ; pop r1 => r1 = 0x00aa

01 cc    ; push 0xcc
02 02    ; pop r2 => r2 = 0x00cc

01 bb    ; push 0xbb => stack[0] = 0x00bb

05 02    ; test opcode 0x05 với arg = 0x02
36       ; dump
```
![image](https://hackmd.io/_uploads/r16Nr5r0-e.png)
Ta có , `r1 = 0xAA ^ 0xCC = 0x66`, r2 giữ nguyên , stack giữ nguyên.
=> `XOR reg[n-1], reg[n]` kết quả lưu tại `reg[n-1]`.

## 0x06
Chạy tương tự đi `0x04`, `0x05`
![image](https://hackmd.io/_uploads/rJ5GIpr0bg.png)
Test thêm với TH `0x06` nhận 2 ope. 
![image](https://hackmd.io/_uploads/rJ5vd6rCZx.png)
Vậy `0x06` là lệnh cần 2 ope, chạy thêm `06 15 16` thì crash, vậy đây là lệnh cần 2 ope là 2 thanh ghi ,
test 1 số TH
```
r1=aa, r2=aa -> 06 01 02 ->  r1 =0 ; r2 = aa;
r1 = aa , r2 = bb -> 06 01 02 -> r1 = 0 ; r2 = bb;
r1 = aa , r2 = bb -> 06 02 01 -> r1 = aa , r2 = 0;
```
Ta thấy ope đầu tiên là thanh ghi đích, dù TH gì thì nó luôn trả về 0.
Có lẽ đây là lệnh clear flag , còn khả năng khác đây là lệnh `0x66` là load từ memory( ram)
`06 dst src = r[dst] = memory[r[src]]`
lệnh này truy xuất vào bộ nhớ ram động , khi chưa có dữ liệu , vùng này = 0  => không lấy được giá trị , ta phải tìm được lệnh STORE để ghi dữ liệu vào các địa chỉ.
## 0x07
Chạy tương tự `0x04`, `0x05`, trả về lỗi, tương tự `0x06` , `0x07` nhận 2 thanh ghi là tham số.
![Screenshot 2026-05-04 165137](https://hackmd.io/_uploads/SyubpJL0Wx.png)
`07 02 01`  không làm thay đổi r1, r2, stack, vậy nó không phải lệnh liên quan đến các phép toán, vậy nó có thể là lệnh liên quan đến bộ nhớ , có thể là `STORE`.
Vậy ta sẽ test cùng lúc `0x06` và `0x07`.
```
07 02 01 : nghi là ghi r1 vào memory[r2]
06 03 02 : nghi là đọc memory[r2] vào r3.
```
![image](https://hackmd.io/_uploads/Bkw_Jl8Rbl.png)
Ta có : 
```
r1 = 0x00aa
r2 = 0x00bb
r3 = 0x00aa
stack[0] = 0x00cc
```
Ta thấy `r3` nhận đúng giá trị của `r1`, trong khi `r2` dùng để làm địa chỉ lại không đổi, vì vậy có thể suy ra.

```
07 02 01: lấy giá trị r1(0xaa) gán vào memory tại r2(0xbb),  lúc này memory[0xbb] = 0xaa
06 03 02  : Truy cập vào memory tại r2(0xbb) gán vào r3 , nên r3 = 0xaa
```
=> 0x06 - Lệnh Đọc Bộ Nhớ (Memory LOAD): ~~`reg[dst] = memory[reg[addr]]`~~
=> 0x07 - Lệnh Ghi Bộ Nhớ (Memory STORE) :~~`memory[reg[addr]] = reg[src]`~~
## Syscall
Như bên trên thì có , `0x08` là lệnh chạy 1 mình, không cần ope , có thể là nop , ta sẽ test thử.
Nếu 0x08 thực sự là NOP, đặc điểm nhận dạng kỹ thuật của nó là: Không làm thay đổi bất kỳ trạng thái nào của hệ thống, ngoại trừ việc tăng Program Counter (PC).
![image](https://hackmd.io/_uploads/B14-MzUAWg.png)
Vậy đây không phải lệnh NOP, chú ý thanh ghi r0 trả về `0xff` trong khi ta không set giá trị nào cho nó, Vậy có thể đây là lệnh syscall trong đó r0 là giá trị trả về( trong TH trên , gọi thanh ghi r0 là 0(sys_read), nhưng 3 thanh ghi còn lại mang giá trị rác => lỗi => trả về r0 = 0xff) . 
Trong linux,thanh ghi `r0`, thường dùng để xác định mã lệnh cần gọi, và trả về kết quả , nếu kết quả trả về `-1(0xFF)` thì là thất bại.
Ta sẽ test với TH syscall write.
```
0x08 = syscall
r0 = syscall number / return value
r1 = fd
r2 = buffer address trong VM memory
r3 = size
```
payload sẽ như sau:
`write(1, memory + 0, 8)`
```
r0 = 1      ; syscall write
r1 = 1      ; stdout ( in ra màn hình)
r2 = 0      ; offset memory
r3 = 8      ; số byte 
08
36
```
![image](https://hackmd.io/_uploads/BkKo2Q80-e.png)
Với payload trên thì output là 8 byte `\x00` , `r0 = 8` ( số byte đã ghi thành công), do ban đầu ta chưa sử dụng các lệnh như STORE với LOAD để tạo memory nên khi write ra tìm toàn byte `\x00`
Ta sẽ test thử TH STORE thử để xem nó có in ra không.
payload sẽ như sau:
```
Ghi `A` = 0x41 vào memory[0] bằng 0x07
gọi write(1, memomy +0 , 1) 

01 41 02 04 ; r4 = 41 , byte cần ghi 
01 00 02 02 ; r2 = 0 , địa chỉ memory
07 02 04 ; memory[r2] = r4;
01 01 02 00 ; r0 = 1 : sys_write
01 01 02 01 ; r1 = 1  : stdout
01 00 02 02 : r2 =  ; memory address
01 01 02 03 : r3 = 1: số byte
08 : syscall
36 : debug
```
![image](https://hackmd.io/_uploads/H1_ExLUR-l.png)
Ta thấy kết quả là `\x00` thay vì `A` như mong đợi , trong khi `r0` trả về 1 ( thành công in ra), vậy có vẻ lỗi là ở `0x07` , có vẻ nó không phải là  `STORE memory[reg[op1]] = reg[op2]`.
Mà là `0x07 memory[op1] reg[op2]`
Trong TH trên , `07 02 04 ` sẽ thành ghi giá trị `r4` vào mem ở vị trí `0x02` => A ở `mem[0x02]`.
Lúc gọi `sys_write` với `r2 = 0` thì lại đọc ở vị trí 0x00 nên không in ra gì thử đổi `r2 = 0x02`
![image](https://hackmd.io/_uploads/HklgKUI0We.png)
Test thêm TH , op1 không phải thanh ghi mà là 1 giá trị rác nào đấy thử
![image](https://hackmd.io/_uploads/HJA3wbwAbg.png)
Vẫn in ra A.
=> Vậy nó là `0x07: STORE memory[op1] reg[op2]`
Còn `0x06 :LOAD reg[op1] = memory[op2] ` 
# Lấy flag
Vậy là đã có đủ các lệnh cần thiết, để lấy được flag , ý tưởng là mở file `flag.txt` đọc rồi in ra màn hình ( open- read - write )
Tạo chuỗi:
```
# Tạo chuỗi "flag.txt" vào mem từ 0xA0
payload = b''
payload += b'\x01\0x66'    : ( 0x66 là f)
payload += b'\x02\x04'     : r4 = 0x66
payload += b'\x07\x0A0\04' : mem[0xA0] = 0x66
tương tự đến hết  chuỗi flag.txt, kết thúc chuỗi cần truyền \x00 
```
Phần open:
```
Open(sys_open): 
payload += b'x01\x02\x02\x00' : r0 = 1; lệnh sys_open
payload += b'\x01\xA0\x02\x01': r1 = A0 ; <- trỏ đến chuỗi flag.txt
payload += b'\x01\x00\x02\x02' : r2 = 0 ;  
payload += b'\x01\x00\x02\x03' : r3 = 0 ;
payload += b'\x08' : syscall
# Sau lệnh này, Kernel trả giá trị FD vào thanh ghi r0.
```
Phần read:
Để gọi được flag.txt , ta cần fd của nó mà nó trả về r0 
=> Ta cần chuyển nó sang r1, do chưa tìm thấy lệnh mov giá trị giữa các thanh ghi ( em lười ) nên sẽ tận dụng str và load.
```
payload += b'\x07\x0F\x00' : mem[0x0F] = r0;
payload += b'\x06\x01\x0F' : r1 = mem[0x0F]
payload += b'\x01\x00\x02\x00 : r0 = 0: lệnh gọi sys_read
                              :r1 hiện tại đã chứa FD
payload += b'\x01\xC0\x02\x02' : r2 = 0xC0 ( nơi chứa flag)
payload += b'\x01\x40\x02\x01' : đọc x40 byte
payload += b'\x08' : syscall
```
Phần Write:
```
payload += b'\x01\x01\x01\x00' :  r0 = 0 ; sys_write 
payload += b'\x01\x01\x02\x01' : r1 = 1: fd
payload += b'\x01\xC0\x02\x02' : r2 = 0xC0 : nơi chứa flag
payload += b'\x01\x40\x02\x01' : r3 = 0x40 : In ra 0x40 bytes
```
Ghép hết vào chạy thử thì xuất hiện lỗi
![image](https://hackmd.io/_uploads/HkA75gwRWg.png)
Lỗi :0, Mà lỗi này là ở chương trình không nhận opcode chứ không phải do crash, thì em nhận ra VM này từ chối nhận 1 số kí tự, chạy thử với payload đã in ra `A` ở `0x07` .
![image](https://hackmd.io/_uploads/Bk823lwA-g.png)
`0x66` là f, thử tiếp với các kí tự còn lại của `flag.txt` thì nó chặn hết thật. 
Vậy ta sẽ sửa lại phần tạo chuỗi , để né chuỗi , ta sẽ dùng XOR do tính đối xứng của nó .
Tạo chuỗi mới:
```python=
# Khởi tạo chuỗi đích, khóa XOR và địa chỉ RAM bắt đầu ghi
target_str = b"flag.txt\x00"
key = 0xAA  ( key nào cũng được sao cho né hết các kí tự flag.txt)
base_addr = 0xA0

payload = b''

for i, char in enumerate(target_str):
    # enc_char = char ^ key 
    
    # Sinh bytecode nạp ký tự đã mã hóa vào r0
    payload += bytes([0x01, enc_char, 0x02, 0x00])
    
    # Sinh bytecode nạp khóa giải mã vào r1
    payload += bytes([0x01, key, 0x02, 0x01])
    
    # XOR của VM (r0 = r0 ^ r1). Kết quả r0 chứa mã ASCII thật.
    payload += bytes([0x05, 0x01])
    
    # 5. Kích hoạt lệnh STORE tĩnh: memory[base_addr + i] = r0
    payload += bytes([0x07, base_addr + i, 0x00])

# Lúc này, từ địa chỉ 0xA0 đến 0xA8 trong RAM của VM đã chứa chuỗi "flag.txt\x00" hoàn chỉnh.
```
Sửa lại script , ta có flag 
![image](https://hackmd.io/_uploads/SJlvMZPRZx.png)
