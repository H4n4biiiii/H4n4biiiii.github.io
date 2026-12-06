# Anti-debug
`AntiDebug` là các kỹ thuật được sử dụng để vô hiệu hóa các Debugger, nhằm mục đích gây khó khăn cho công việc Reverse.
Mục đích:
-Chống reverse engineering.
-Bảo vệ thuật toán, key, license.
-Gây rối, làm debugger crash hoặc làm chương trình chạy sai logic khi bị debug
## 1.Debug-flag
### 1.1 Win32 API
- Đây là cách phổ biến nhất, dựa vào các hàm API của Windows để kiểm tra các cờ (flags) hệ thống.
#### 1.1 IsDebuggerPresent()
- Hàm `kernel32!IsDebuggerPresent()` xác định xem tiến trình hiện tại có đang bị debug như OllyDbg hoặc x64dbg hay không. Hàm này kiểm tra cờ `BeingDebugged` trong cấu trúc `PEB (Process Environment Block)`.
- Code:
```cpp
#include<stdio.h>
#include<windows.h>
int main(){
    if (IsDebuggerPresent()){
        ExitProcess(-1);
    } else {
        printF("hello");
    }
    return 0;
}
```
#### 1.2 CheckRemoteDebuggerPresent()
- Hàm `kernel32!CheckRemoteDebuggerPresent()` kiểm tra xem trình debug (trong một tiến trình khác trên cùng một máy) có được đính kèm vào tiến trình hiện tại hay không.
- Code:
```cpp=
#include <windows.h>
#include <stdio.h>

int main() {
    BOOL bDebuggerPresent = FALSE;
    if (CheckRemoteDebuggerPresent(GetCurrentProcess(), &bDebuggerPresent) && bDebuggerPresent) {
        ExitProcess(-1);
    }
    printf("chạy bình thường");
    return 0;
}
```
#### 1.3 NtQueryInformationProcess()
- Hàm `ntdll!NtQueryInformationProcess()` có thể lấy nhiều loại thông tin từ tiến trình. Nó cho phép tham số `ProcessInformationClass` chỉ định loại thông tin bạn muốn lấy và xác định kiểu dữ liệu đầu ra của tham số `ProcessInformation`. 
##### 1.3.1. ProcessDebugPort
- Có thể truy xuất số cổng của debugger cho tiến trình bằng cách sử dụng `ntdll!NtQueryInformationProcess()`. Có một lớp thông tin đã được [tài liệu](https://learn.microsoft.com/en-us/windows/win32/api/winternl/nf-winternl-ntqueryinformationprocess#PROCESSDEBUGPORT) hóa tên là `ProcessDebugPort`, lớp này sẽ trả về một giá trị DWORD bằng 0xFFFFFFFF nếu tiến trình đang bị debug.
Cấu trúc hàm: `ntdll!NtQueryInformationProcess()`:
```cpp
NTSTATUS WINAPI NtQueryInformationProcess(
  _In_      HANDLE           ProcessHandle,
  _In_      PROCESSINFOCLASS ProcessInformationClass,
  _Out_     PVOID            ProcessInformation,
  _In_      ULONG            ProcessInformationLength,
  _Out_opt_ PULONG           ReturnLength
);
```
`ProcessInformationClass` là cái quan trọng nhất, Nó là một giá trị `enum`. Tùy vào giá trị này mà cấu trúc dữ liệu trả về ở tham số thứ 3 sẽ khác nhau. Trong đó có:
+ `ProcessDebugPort (7):` Khi một chương trình được debug, hệ điều hành sẽ thiết lập một cổng giao tiếp (port) để debugger trao đổi thông tin với tiến trình đó (như các lệnh breakpoint, exception), sẽ trả về `-1` (0xFFFFFFFF) nếu đang bị debug.
+ `ProcessDebugObjectHandle(30)`: Khi một phiên debug bắt đầu, một `Debug Object` được tạo ra trong kernel. Class này yêu cầu hệ điều hành đưa cho nó cái `handle` của object đó, Nếu Handle trả về khác NULL tức là có Debugger.
+ `ProcessDebugFlags(31)`: Đây là class kiểm tra cờ `NoDebugInherit` trong cấu trúc `EPROCESS` của kernel, nó kiểm tra xem tiến trình có đang ở trạng thái cho phép debug hay không. Nếu trả về 0: CÓ Debugger (nghĩa là cờ debug đang bật). 
- `ProcessInformation` sẽ là nơi nhận kết quả từ `ProcessInformationClass`
- Code:
```cpp=
#include <windows.h>
#include <stdio.h>

// Định nghĩa các hằng số vì Windows Header không có sẵn
#define ProcessDebugPort 7
#define ProcessDebugObjectHandle 30
#define ProcessDebugFlags 31

typedef LONG NTSTATUS;

typedef NTSTATUS (WINAPI *PNT_QUERY_INFORMATION_PROCESS)(
    HANDLE ProcessHandle,
    DWORD ProcessInformationClass,
    PVOID ProcessInformation,
    ULONG ProcessInformationLength,
    PULONG ReturnLength
);

// Bắt đầu hàm main tại đây
int main() {
    HMODULE hNtdll = GetModuleHandle("ntdll.dll");
    PNT_QUERY_INFORMATION_PROCESS pNtQuery = (PNT_QUERY_INFORMATION_PROCESS)GetProcAddress(hNtdll, "NtQueryInformationProcess");
    
    if (!pNtQuery) return 1;

    HANDLE hProcess = GetCurrentProcess();
    NTSTATUS status;

    // --- CÁCH 1: ProcessDebugPort (7) ---
    DWORD_PTR debugPort = 0;
    status = pNtQuery(hProcess, ProcessDebugPort, &debugPort, sizeof(debugPort), NULL);
    if (status == 0 && debugPort == -1) { // Lưu ý: debugPort thường trả về -1 (0xFFFFFFFF) nếu đang debug
        printf("[!] Phat hien Debugger qua DebugPort!\n");
    }

    // --- CÁCH 2: ProcessDebugObjectHandle (30) ---
    HANDLE hDebugObject = NULL;
    status = pNtQuery(hProcess, ProcessDebugObjectHandle, &hDebugObject, sizeof(hDebugObject), NULL);
    // Nếu status thành công và có Handle hợp lệ -> Có Debugger
    if (status == 0 && hDebugObject != NULL) {
        printf("[!] Phat hien Debugger qua DebugObjectHandle!\n");
    }

    // --- CÁCH 3: ProcessDebugFlags (31) ---
    DWORD debugFlags = 0;
    status = pNtQuery(hProcess, ProcessDebugFlags, &debugFlags, sizeof(debugFlags), NULL);
    // Nếu debugFlags == 0 -> Có Debugger (NoDebugInherit là 0)
    if (status == 0 && debugFlags == 0) {
        printf("[!] Phat hien Debugger qua DebugFlags!\n");
    }
    
    printf("Kiem tra hoan tat\n");
    
    return 0;
}
```
##### 1.4. RtlQueryProcessHeapInformation()
Hàm `ntdll!RtlQueryProcessHeapInformation()` có thể sử dụng để đọc các cờ heap từ bộ nhớ tiến trình trong tiến trình hiện tại. Để sử dụng hàm này cần lưu ý 3 cái:
+ `RtlCreateQueryDebugBuffer`: Tạo một vùng đệm (buffer) đặc biệt để chứa kết quả truy vấn.
+ `RtlQueryProcessHeapInformation:`: Điền thông tin về Heap vào buffer vừa tạo.
+ `RtlDestroyQueryDebugBuffer`:Giải phóng vùng đệm sau khi dùng xong.
Trong cấu trúc Heap trả về, trường quan trọng nhất là `Flags`.
- Ở trạng thái bình thường, Heap mặc định thường chỉ có cờ HEAP_GROWABLE (0x00000002).
- Trạng thái bị Debug (Debugged):
    + `HEAP_TAIL_CHECKING_ENABLED(0x20)`: Thêm các byte mẫu vào cuối khối nhớ để check tràn.
    + `HEAP_FREE_CHECKING_ENABLED(0x40)`: Kiểm tra kỹ khi giải phóng bộ nhớ.
    + `HEAP_VALIDATE_PARAMETERS_ENABLED(0x40000000)`: Kiểm tra kỹ các tham số đầu vào.
Nếu phát hiện `Flags & ~HEAP_GROWABLE) != 0` -> Phát hiện debugger
- Vì đây là các hàm không được tài liệu hóa (undocumented), chúng ta cần tự định nghĩa lại các cấu trúc dữ liệu (struct) để trình biên dịch hiểu được.
```cpp=
#include <windows.h>
#include <stdio.h>

// --- PHẦN KHAI BÁO CẤU TRÚC (BẮT BUỘC ĐỂ TRÌNH BIÊN DỊCH HIỂU) ---

#define HEAP_GROWABLE 0x00000002

typedef struct _RTL_HEAP_INFORMATION {
    PVOID BaseAddress;
    ULONG Flags;                 // <--- Dữ liệu cần soi
    USHORT EntryOverhead;
    USHORT CreatorBackTraceIndex;
    ULONG BytesAllocated;
    ULONG BytesCommitted;
    ULONG Tags;
    ULONG Entries;
    ULONG Blocks;
    ULONG Reserved[4];
} RTL_HEAP_INFORMATION, *PRTL_HEAP_INFORMATION;

typedef struct _RTL_PROCESS_HEAPS {
    ULONG NumberOfHeaps;
    RTL_HEAP_INFORMATION Heaps[1];
} RTL_PROCESS_HEAPS, *PRTL_PROCESS_HEAPS;

typedef struct _RTL_DEBUG_INFORMATION {
    HANDLE SectionHandleClient;
    PVOID ViewBaseClient;
    PVOID ViewBaseTarget;
    ULONG ViewBaseDelta;
    HANDLE EventPairClient;
    HANDLE EventPairTarget;
    HANDLE TargetProcessId;
    HANDLE TargetThreadHandle;
    ULONG Flags;
    ULONG OffsetFree;
    ULONG CommitSize;
    ULONG ViewSize;
    PVOID Modules;
    PVOID BackTraces;
    PRTL_PROCESS_HEAPS Heaps;    // <--- Con trỏ trỏ tới danh sách Heap
    PVOID Locks;
    PVOID SpecificHeap;
    PVOID TargetProcessHandle;
    PVOID VerifierOptions;
    PVOID ProcessHeap;
    PVOID CriticalSectionHandle;
    PVOID CriticalSectionOwnerThread;
    PVOID Reserved[4];
} RTL_DEBUG_INFORMATION, *PRTL_DEBUG_INFORMATION;

// Định nghĩa ngắn gọn con trỏ hàm
typedef PRTL_DEBUG_INFORMATION (NTAPI *P_Create)(ULONG, BOOLEAN);
typedef NTSTATUS (NTAPI *P_Query)(PRTL_DEBUG_INFORMATION);
typedef NTSTATUS (NTAPI *P_Destroy)(PRTL_DEBUG_INFORMATION);

// --- HÀM MAIN ---

int main() {
    // 1. Lấy địa chỉ các hàm cần thiết từ ntdll.dll
    HMODULE hNtdll = GetModuleHandle("ntdll.dll");
    
    P_Create  RtlCreate  = (P_Create) GetProcAddress(hNtdll, "RtlCreateQueryDebugBuffer");
    P_Query   RtlQuery   = (P_Query)  GetProcAddress(hNtdll, "RtlQueryProcessHeapInformation");
    P_Destroy RtlDestroy = (P_Destroy)GetProcAddress(hNtdll, "RtlDestroyQueryDebugBuffer");

    // 2. Tạo Buffer (vùng nhớ đệm) để chứa thông tin debug
    PRTL_DEBUG_INFORMATION buffer = RtlCreate(0, FALSE);

    // 3. Gọi hàm Query để Windows điền thông tin Heap vào buffer
    RtlQuery(buffer);

    // 4. Lấy Flags của Heap đầu tiên (Heap chính của process)
    ULONG flags = buffer->Heaps->Heaps[0].Flags;

    // 5. Dọn dẹp buffer sau khi dùng xong
    RtlDestroy(buffer);

    // 6. In kết quả và kiểm tra
    printf("Heap Flags hien tai: 0x%X\n", flags);

    // Logic: Nếu cờ khác 0x2 (HEAP_GROWABLE) -> Có Debugger
    if ((flags & ~HEAP_GROWABLE) != 0) {
        printf("=> PHAT HIEN DEBUGGER!\n");
    } else {
        printf("=> Khong co Debugger.\n");
    }

    getchar();
    return 0;
}
```
##### 1.5 RtlQueryProcessDebugInformation()
Hàm `ntdll!RtlQueryProcessDebugInformation()` có thể được sử dụng để đọc 1 số trường từ tiến trình bộ nhớ của tiến trình được yêu cầu, bao gồm cả cờ heap.Nó cho phép một tiến trình (A) truy vấn thông tin debug của một tiến trình (B) bất kỳ thông qua Process ID (PID).
- Code, tương tự 1.4 nhưng giờ ta phải truyền thêm PID và Cờ (Mask) để biết muốn lấy thông tin gì (ở đây là lấy Heap).
```cpp=
#include <windows.h>
#include <stdio.h>

// --- 1. KHAI BÁO CẤU TRÚC (GIỮ NGUYÊN NHƯ CŨ) ---

#define HEAP_GROWABLE 0x00000002

// Thêm 2 cờ này để dùng cho hàm 1.5
#define PDI_HEAPS 0x01
#define PDI_HEAP_BLOCKS 0x02

typedef struct _RTL_HEAP_INFORMATION {
    PVOID BaseAddress;
    ULONG Flags;                 // <--- Vẫn soi cái này
    USHORT EntryOverhead;
    USHORT CreatorBackTraceIndex;
    ULONG BytesAllocated;
    ULONG BytesCommitted;
    ULONG Tags;
    ULONG Entries;
    ULONG Blocks;
    ULONG Reserved[4];
} RTL_HEAP_INFORMATION, *PRTL_HEAP_INFORMATION;

typedef struct _RTL_PROCESS_HEAPS {
    ULONG NumberOfHeaps;
    RTL_HEAP_INFORMATION Heaps[1];
} RTL_PROCESS_HEAPS, *PRTL_PROCESS_HEAPS;

typedef struct _RTL_DEBUG_INFORMATION {
    HANDLE SectionHandleClient;
    PVOID ViewBaseClient;
    PVOID ViewBaseTarget;
    ULONG ViewBaseDelta;
    HANDLE EventPairClient;
    HANDLE EventPairTarget;
    HANDLE TargetProcessId;
    HANDLE TargetThreadHandle;
    ULONG Flags;
    ULONG OffsetFree;
    ULONG CommitSize;
    ULONG ViewSize;
    PVOID Modules;
    PVOID BackTraces;
    PRTL_PROCESS_HEAPS Heaps;    // <--- Con trỏ trỏ tới danh sách Heap
    PVOID Locks;
    PVOID SpecificHeap;
    PVOID TargetProcessHandle;
    PVOID VerifierOptions;
    PVOID ProcessHeap;
    PVOID CriticalSectionHandle;
    PVOID CriticalSectionOwnerThread;
    PVOID Reserved[4];
} RTL_DEBUG_INFORMATION, *PRTL_DEBUG_INFORMATION;

// --- 2. ĐỊNH NGHĨA CON TRỎ HÀM (THAY ĐỔI P_Query) ---

typedef PRTL_DEBUG_INFORMATION (NTAPI *P_Create)(ULONG, BOOLEAN);
typedef NTSTATUS (NTAPI *P_Destroy)(PRTL_DEBUG_INFORMATION);

// KHÁC BIỆT: Hàm này nhận 3 tham số (PID, Mask, Buffer)
typedef NTSTATUS (NTAPI *P_QueryDebug)(ULONG, ULONG, PRTL_DEBUG_INFORMATION);

// --- 3. HÀM MAIN ---

int main() {
    // A. Lấy địa chỉ hàm (Thay đổi tên hàm cần tìm)
    HMODULE hNtdll = GetModuleHandle("ntdll.dll");
    
    P_Create     RtlCreate      = (P_Create)     GetProcAddress(hNtdll, "RtlCreateQueryDebugBuffer");
    P_QueryDebug RtlQueryDebug  = (P_QueryDebug) GetProcAddress(hNtdll, "RtlQueryProcessDebugInformation"); // <--- Hàm 1.5
    P_Destroy    RtlDestroy     = (P_Destroy)    GetProcAddress(hNtdll, "RtlDestroyQueryDebugBuffer");

    // B. Tạo Buffer
    PRTL_DEBUG_INFORMATION buffer = RtlCreate(0, FALSE);

    // C. Gọi hàm (KHÁC BIỆT LỚN NHẤT)
    // Tham số 1: PID hiện tại (GetCurrentProcessId)
    // Tham số 2: Mask (PDI_HEAPS | PDI_HEAP_BLOCKS) để bảo nó "Lấy thông tin Heap cho tao"
    // Tham số 3: Buffer
    RtlQueryDebug(GetCurrentProcessId(), PDI_HEAPS | PDI_HEAP_BLOCKS, buffer);

    // D. Lấy Flags (Giống hệt code cũ)
    // Lưu ý: Nếu RtlQueryDebug thất bại, buffer->Heaps có thể là NULL, nhưng ở đây ta làm gọn nên bỏ qua check lỗi
    ULONG flags = buffer->Heaps->Heaps[0].Flags;

    // E. Dọn dẹp
    RtlDestroy(buffer);

    // F. Kiểm tra
    printf("Heap Flags: 0x%X\n", flags);

    if ((flags & ~HEAP_GROWABLE) != 0) {
        printf("=> PHAT HIEN DEBUGGER!\n");
    } else {
        printf("=> Khong co Debugger.\n");
    }
    getchar();
    return 0;
}
```
##### 1.6 NtQuerySystemInformation()
Hàm `ntdll!NtQuerySystemInformation()` chấp nhận 1 tham số như là 1 lớp thông tin để truy vấn. Phần lớn các lớp này không được `Undocumented` . Bao gồm lớp `SystemKernelDebuggerInformation (0x23)`. Lớp `SystemKernelDebuggerInformation` sẽ trả giá trị của 2 cờ, `KdDebuggerEnabled` ở `al`, và `KdDebuggerNotPresent` ở `ah`. Vì vậy nếu giá trị trả về ở ah bằng 0 thì có kernel debugger.
Code C:
```cpp=
#include <windows.h>
#include <stdio.h>

// 1. Định nghĩa cấu trúc kết quả trả về (2 bytes)
typedef struct {
    BOOLEAN DebuggerEnabled;
    BOOLEAN DebuggerNotPresent;
} SYSTEM_KERNEL_DEBUGGER_INFORMATION;

// 2. Định nghĩa con trỏ hàm
typedef NTSTATUS (WINAPI *PNT_QUERY)(ULONG, PVOID, ULONG, PULONG);

int main() {
    // Lấy địa chỉ hàm trực tiếp
    PNT_QUERY NtQuerySystemInformation = (PNT_QUERY)GetProcAddress(
        GetModuleHandle("ntdll.dll"), "NtQuerySystemInformation"
    );

    SYSTEM_KERNEL_DEBUGGER_INFORMATION debugInfo = {0};
    
    // Gọi hàm với Class 35 (SystemKernelDebuggerInformation)
    // 0 = STATUS_SUCCESS
    if (NtQuerySystemInformation(35, &debugInfo, sizeof(debugInfo), NULL) == 0) {
        
        // Logic: Nếu Debugger bật (Enabled) VÀ Debugger đang có mặt (!NotPresent)
        if (debugInfo.DebuggerEnabled && !debugInfo.DebuggerNotPresent) {
            printf("PHAT HIEN: May tinh dang bi Kernel Debug!\n");
        } else {
            printf("He thong binh thuong.\n");
        }
    }

    getchar();
    return 0;
}
```
- Lưu ý: Đoạn code này chỉ hoạt động trên phiên bản WinXP.
### 2.Manual check.
Những cách sau sử dụng để phát hiện debug mà không cần sử dụng các hàm API mà kiểm tra tiến trình bộ nhớ 1 cách thủ công.
### 2.1 PEB!BeingDebugged Flag
- 1 cách khác để kiểm tra cờ `BeingDebugged ` của PEB mà không cần gọi `IsDebuggerPresent()`.
- Code C
```cpp=
#include <windows.h>
#include <stdio.h>
#include <intrin.h> // Thư viện để dùng __readgsqword / __readfsdword

int CheckBeingDebugged_Manual() {
    // Biến lưu địa chỉ cơ sở của PEB
    ULONG_PTR pPebBaseAddress;
    
    // 1. Lấy địa chỉ PEB (Process Environment Block)
    // Địa chỉ PEB nằm ở thanh ghi đoạn (Segment Register) khác nhau tùy kiến trúc
#ifdef _WIN64
    // Với 64-bit: PEB nằm tại GS:[0x60]
    pPebBaseAddress = __readgsqword(0x60);
#else
    // Với 32-bit: PEB nằm tại FS:[0x30]
    pPebBaseAddress = __readfsdword(0x30);
#endif

    // 2. Đọc cờ BeingDebugged
    // Cờ này nằm ở offset thứ 2 (0x02) tính từ đầu PEB.
    // Kiểu dữ liệu là BYTE (unsigned char)
    unsigned char beingDebuggedFlag = *(unsigned char*)(pPebBaseAddress + 2);

    return (int)beingDebuggedFlag;
}

int main() {
    printf("Dang kiem tra PEB!BeingDebugged...\n");

    if (CheckBeingDebugged_Manual()) {
        printf(">>> PHAT HIEN: Chuong trinh dang chay duoi Debugger!\n");
        // Hanh dong chong che: Exit, crash, hoac giai ma sai
    } else {
        printf(">>> AN TOAN: Khong phat hien Debugger.\n");
    }
    return 0;
}
```
### 2.2. NtGlobalFlag
Trường `NtGlobalFlag` nằm trong PEB, có giá trị mặc định là 0, nằm ở:
+ `offset 0x68` trên win32
+ `offset 0xBC` trên win64
Việc gắn debug không làm thay đổi giá trị của NtGlobalFlag . Tuy nhiên, nếu tiến trình được tạo bởi debugger, các cờ sau sẽ được thiết lập:
- FLG_HEAP_ENABLE_TAIL_CHECK (0x10)
- FLG_HEAP_ENABLE_FREE_CHECK (0x20)
- FLG_HEAP_VALIDATE_PARAMETERS (0x40)
Code C:
```cpp=
#define FLG_HEAP_ENABLE_TAIL_CHECK   0x10
#define FLG_HEAP_ENABLE_FREE_CHECK   0x20
#define FLG_HEAP_VALIDATE_PARAMETERS 0x40
#define NT_GLOBAL_FLAG_DEBUGGED (FLG_HEAP_ENABLE_TAIL_CHECK | FLG_HEAP_ENABLE_FREE_CHECK | FLG_HEAP_VALIDATE_PARAMETERS)

#ifndef _WIN64
PPEB pPeb = (PPEB)__readfsdword(0x30);
DWORD dwNtGlobalFlag = *(PDWORD)((PBYTE)pPeb + 0x68);
#else
PPEB pPeb = (PPEB)__readgsqword(0x60);
DWORD dwNtGlobalFlag = *(PDWORD)((PBYTE)pPeb + 0xBC);
#endif // _WIN64
 
if (dwNtGlobalFlag & NT_GLOBAL_FLAG_DEBUGGED)
    goto being_debugged;
```
### 2.3. Heap Flags
Trong Heap, ghi phát hiện debugger có 2 trường bị ảnh hưởng:
- **Flags**: Cờ trạng thái của Heap.(HEAP_GROWABLE khi không debug)
- **ForceFlags**: Cờ ép buộc của Heap(0 khi không debug)
Giá trị của hai trường này sẽ thay đổi khi có debugger đang chạy, nhưng cách thay đổi phụ thuộc vào phiên bản Windows.
**Khi phát hiện debugger, trường Flags sẽ thiết các tổ hợp flag sau trên Windows NT, Windows 2000, and 32-bit Windows XP:**
    - HEAP_GROWABLE (2).
    - HEAP_TAIL_CHECKING_ENABLED (0x20).
    - HEAP_FREE_CHECKING_ENABLED (0x40).
    - HEAP_SKIP_VALIDATION_CHECKS (0x10000000).
    - HEAP_VALIDATE_PARAMETERS_ENABLED (0x40000000).
    
**Khi phát hiện debugger, trường Flags sẽ thiết các tổ hợp flag sau trên Windows NT, Windows 2000, and 32-bit Windows XP:**
  - HEAP_GROWABLE (2)
- HEAP_TAIL_CHECKING_ENABLED (0x20)
- HEAP_FREE_CHECKING_ENABLED (0x40)
- HEAP_VALIDATE_PARAMETERS_ENABLED (0x40000000)
    
**Khi phát hiện debugger, trường ForceFlags sẽ thiết lập tổ hợp các cờ sau:**
- HEAP_TAIL_CHECKING_ENABLED (0x20)
- HEAP_FREE_CHECKING_ENABLED (0x40)
- HEAP_VALIDATE_PARAMETERS_ENABLED (0x40000000)
Code C:
```cpp=
bool Check()
{
#ifndef _WIN64
    PPEB pPeb = (PPEB)__readfsdword(0x30);
    PVOID pHeapBase = !m_bIsWow64
        ? (PVOID)(*(PDWORD_PTR)((PBYTE)pPeb + 0x18))
        : (PVOID)(*(PDWORD_PTR)((PBYTE)pPeb + 0x1030));
    DWORD dwHeapFlagsOffset = IsWindowsVistaOrGreater()
        ? 0x40
        : 0x0C;
    DWORD dwHeapForceFlagsOffset = IsWindowsVistaOrGreater()
        ? 0x44 
        : 0x10;
#else
    PPEB pPeb = (PPEB)__readgsqword(0x60);
    PVOID pHeapBase = (PVOID)(*(PDWORD_PTR)((PBYTE)pPeb + 0x30));
    DWORD dwHeapFlagsOffset = IsWindowsVistaOrGreater()
        ? 0x70 
        : 0x14;
    DWORD dwHeapForceFlagsOffset = IsWindowsVistaOrGreater()
        ? 0x74 
        : 0x18;
#endif // _WIN64

    PDWORD pdwHeapFlags = (PDWORD)((PBYTE)pHeapBase + dwHeapFlagsOffset);
    PDWORD pdwHeapForceFlags = (PDWORD)((PBYTE)pHeapBase + dwHeapForceFlagsOffset);
    return (*pdwHeapFlags & ~HEAP_GROWABLE) || (*pdwHeapForceFlags != 0);
}
```
### 2.4. Heap Protection
Khi một ứng dụng được khởi chạy bởi một debugger, Windows Heap Manager sẽ tự động thay đổi hành vi quản lý bộ nhớ để hỗ trợ lập trình viên tìm lỗi (ví dụ: tràn bộ nhớ đệm).
Việc thay đổi này được điều khiển bởi một trường trong cấu trúc PEB gọi là `NtGlobalFlag`. Khi cờ này được bật, Windows sẽ thêm các "byte đặc biệt" vào các khối bộ nhớ được cấp phát.
**Heap Tail Checking (0xABABABAB)**
Cờ `HEAP_TAIL_CHECKING_ENABLED` nằm trong `NtGlobalFlag`, chuỗi byte `0xABABABAB` này: 
- 32-bit: Thêm 2 lần (8 bytes) vào sau khối heap.
- 64-bit: Thêm 4 lần (16 bytes) vào sau khối heap.
Mục đích của Windows: Để phát hiện lỗi tràn bộ nhớ đệm (buffer overflow).

**Heap Free Checking (0xFEEEFEEE)**
Cờ `HEAP_FREE_CHECKING_ENABLED` nằm trong `NtGlobalFlag`. Khi một khối bộ nhớ bị giải phóng (free), và nếu còn dư byte trống chưa khớp với khối tiếp theo, hệ thống sẽ điền đoạn trống đó bằng chuỗi 0xFEEEFEEE.
Mục tiêu là để giúp phát hiện việc truy cập bộ nhớ sau khi đã bị free.
Code C:
```cpp=
bool Check()
{
    PROCESS_HEAP_ENTRY HeapEntry = { 0 };
    do
    {
        if (!HeapWalk(GetProcessHeap(), &HeapEntry))
            return false;
    } while (HeapEntry.wFlags != PROCESS_HEAP_ENTRY_BUSY);

    PVOID pOverlapped = (PBYTE)HeapEntry.lpData + HeapEntry.cbData;
    return ((DWORD)(*(PDWORD)pOverlapped) == 0xABABABAB);
}
```
```cpp=
bool CheckFree()
{
    PROCESS_HEAP_ENTRY HeapEntry = { 0 };
    do
    {
        if (!HeapWalk(GetProcessHeap(), &HeapEntry))
            return false;
    } while (HeapEntry.wFlags & PROCESS_HEAP_ENTRY_BUSY);
    return ((DWORD)(*(PDWORD)HeapEntry.lpData) == 0xFEEEFEEE);
}
```
### 2.5 Check KUSER_SHARED_DATA structure
`KUSER_SHARED_DATA` là một cấu trúc dữ liệu đặc biệt trong Windows được thiết kế để chia sẻ thông tin giữa `Kernel Mode`  và `User Mode`.
Trong `User Mode`, cấu trúc này luôn luôn nằm tại địa chỉ bộ nhớ `0x7FFE0000` (trên cả hệ thống 32-bit và 64-bit). Điều này giúp nó dễ dàng truy cập mà không cần API. Kernel sẽ ghi dữ liệu vào vùng này, và User Mode chỉ có thể đọc (Read-Only).
 Nếu một Kernel Debugger (như WinDbg qua cáp nối tiếp, hoặc máy ảo debug) đang gắn vào hệ điều hành, Windows sẽ bật cờ `KdDebuggerEnabled`.Lúc này, mã chương trình sẽ đọc trực tiếp giá trị tại địa chỉ `0x7FFE02D4`. Nếu giá trị byte tại 0x7FFE02D4 là 0x1 (TRUE) $\rightarrow$ Hệ thống đang bị Kernel Debug.
Code C:
```cpp=
bool check_kuser_shared_data_structure()
{
    unsigned char b = *(unsigned char*)0x7ffe02d4;
    return ((b & 0x01) || (b & 0x02));
}
```
## 2.Object Handles
Object Handles là các định danh (ID) do hệ điều hành cấp để một tiến trình (process) có thể tham chiếu và thao tác với các đối tượng hệ thống thông qua `handle`
Trong Windows, “đối tượng” có thể là:
- File
- Process
- Thread
- Mutex / Semaphore
- Event
- Registry key
- Token
- Section (shared memory)
- ...
### 2.1. OpenProcess()
- 1 số debuggers có thể bị phát hiện bởi sử dụng hàm `kernel32!OpenProcess()` trong tiến trình ` csrss.exe` . Việc gọi hàm này chỉ thành công bởi người dùng có `admin` và quyền debug.
- Nếu hàm trả về `Valid Handle` $\rightarrow$ Chương trình đang có quyền `SeDebugPrivilege`. Điều này rất bất thường và khả năng cao là do Debugger đã cấp quyền này $\rightarrow$ Phát hiện Debug.
Code C:
```cpp=
typedef DWORD (WINAPI *TCsrGetProcessId)(VOID);

bool Check()
{   
    HMODULE hNtdll = LoadLibraryA("ntdll.dll");
    if (!hNtdll)
        return false;
    
    TCsrGetProcessId pfnCsrGetProcessId = (TCsrGetProcessId)GetProcAddress(hNtdll, "CsrGetProcessId");
    if (!pfnCsrGetProcessId)
        return false;

    HANDLE hCsr = OpenProcess(PROCESS_ALL_ACCESS, FALSE, pfnCsrGetProcessId());
    if (hCsr != NULL)
    {
        CloseHandle(hCsr);
        return true;
    }        
    else
        return false;
}
```
### 2.2. CreateFile()
Khi một Debugger bắt đầu chạy một chương trình (hoặc attach vào nó), sự kiện `CREATE_PROCESS_DEBUG_EVENT` sẽ xảy ra. Để giúp Debugger đọc thông tin gỡ lỗi, Windows sẽ tự động mở file .exe của chương trình mục tiêu và trao cái `Handle` đó cho Debugger thông qua cấu trúc `CREATE_PROCESS_DEBUG_INFO`.
Lúc này, Debugger đang nắm giữ một `Handle` tới file.exe
Nếu debugger quên đóng handle này, thì file thực thi vẫn đang bị chiếm giữ, và không thể được mở lại với quyền exclusive access (độc quyền).
- Dựa vào đó, ta có thể phát hiện chương trình đang bị debug bằng cách gọi API `CreateFileW()` hoặc `CreateFileA()` từ `kernel32.dll` để cố gắng mở lại chính file thực thi của chương trình với quyền exclusive. Nếu lệnh mở file thất bại → rất có thể đang bị debugger giữ file → chương trình đang bị debug.
Code C:
```cpp=
bool Check()
{
    CHAR szFileName[MAX_PATH];
    if (0 == GetModuleFileNameA(NULL, szFileName, sizeof(szFileName)))
        return false;
    
    return INVALID_HANDLE_VALUE == CreateFileA(szFileName, GENERIC_READ, 0, NULL, OPEN_EXISTING, 0, 0);
}
```
### 2.3 CloseHandle()
Nếu 1 tiến trình được chạy dưới 1 debugger và 1 `hanlde` không hợp lệ được truyền bởi `ntdll!NtClose()` hoặc `kernel32!CloseHandle()`, lúc đó `EXCEPTION_INVALID_HANDLE (0xC0000008)` sẽ xuất hiện. `exception` có thể được bắt bởi `exception handler`. Nếu tiến trình được được duyệt bởi `exception handler` , nghĩa là là có debugger.
Trường hợp chạy bình thường (Không có Debugger):
- Hàm CloseHandle chỉ đơn giản trả về lỗi.
- Không có ngoại lệ nào được tạo ra.
- Chương trình tiếp tục chạy xuống dòng return false $\rightarrow$ Không phát hiện.

Trường hợp đang bị Gỡ lỗi (Có Debugger):
- Khi phát hiện tiến trình đang bị debug mà lại đóng một handle rác, Windows sẽ ném ra một ngoại lệ đặc biệt là `EXCEPTION_INVALID_HANDLE (0xC0000008)`.
- Khối lệnh `__except` sẽ bắt được ngoại lệ này.Chương trình nhảy vào xử lý ngoại lệ và trả về true $\rightarrow$ Phát hiện Debugger.
Code C:
```cpp=
bool Check()
{
    __try
    {
        CloseHandle((HANDLE)0xDEADBEEF);
        return false;
    }
    __except (EXCEPTION_INVALID_HANDLE == GetExceptionCode()
                ? EXCEPTION_EXECUTE_HANDLER 
                : EXCEPTION_CONTINUE_SEARCH)
    {
        return true;
    }
}
```
### 2.4 LoadLibrary()
Khi 1 file được tải vào bộ nhớ xử lí dùng `kernel32!LoadLibraryW()` hoặc hàm `kernel32!LoadLibraryA()`, `LOAD_DLL_DEBUG_EVENT` sẽ xảy ra.
- `Handle` của file được tải lên sẽ được lưu trong cấu trúc `LOAD_DLL_DEBUG_INFO`. Vì vậy, debugger có thể đọc thông tin debug từ file này. Nếu `handle` không được đóng bởi debugger, file sẽ không được mở với `exclusive access`. 1 số debugger có thể quên đóng `handle` này.

Dựa vào đó, ta có thể phát hiện chương trình đang bị debug bằng cách nạp 1 tệp bằng `LoadLibraryA()` sau đó gọi `CreateFileA()` từ kernel32.dll để cố gắng mở lại chính file thực thi của chương trình với quyền exclusive. Nếu lệnh mở file thất bại → rất có thể đang bị debugger giữ file → chương trình đang bị debug.
Code C:
```cpp=
bool Check()
{
    CHAR szBuffer[] = { "C:\\Windows\\System32\\calc.exe" };
    LoadLibraryA(szBuffer);
    return INVALID_HANDLE_VALUE == CreateFileA(szBuffer, GENERIC_READ, 0, NULL, OPEN_EXISTING, 0, NULL);
}
```
### 2.5 NtQueryObject()
- Khi 1 phiên debugging bắt đầu, 1 đối tượng `kernel` gọi là `debug object` được tạo ra, và `hanlde` được liên kết với nó. Sử dụng hàm `ntdll!NtQueryObject()`, nó có thể truy vấn 1 loạt các đối tượng đang tồn tại và kiểm tra số lượng `handle` liên kết với bất kì `debug object` đang tồn tại.
- Tuy nhiên kỹ thuật này không thể chắc chắn tiến trình hiện tại có bị debugged hay không . Nó chỉ cho biết rằng có một trình debug đang chạy trên hệ thống kể từ lúc khởi động máy.
Code C:
```cpp=
typedef struct _OBJECT_TYPE_INFORMATION
{
    UNICODE_STRING TypeName;
    ULONG TotalNumberOfHandles;
    ULONG TotalNumberOfObjects;
} OBJECT_TYPE_INFORMATION, *POBJECT_TYPE_INFORMATION;

typedef struct _OBJECT_ALL_INFORMATION
{
    ULONG NumberOfObjects;
    OBJECT_TYPE_INFORMATION ObjectTypeInformation[1];
} OBJECT_ALL_INFORMATION, *POBJECT_ALL_INFORMATION;

typedef NTSTATUS (WINAPI *TNtQueryObject)(
    HANDLE                   Handle,
    OBJECT_INFORMATION_CLASS ObjectInformationClass,
    PVOID                    ObjectInformation,
    ULONG                    ObjectInformationLength,
    PULONG                   ReturnLength
);

enum { ObjectAllTypesInformation = 3 };

#define STATUS_INFO_LENGTH_MISMATCH 0xC0000004

bool Check()
{
    bool bDebugged = false;
    NTSTATUS status;
    LPVOID pMem = nullptr;
    ULONG dwMemSize;
    POBJECT_ALL_INFORMATION pObjectAllInfo;
    PBYTE pObjInfoLocation;
    HMODULE hNtdll;
    TNtQueryObject pfnNtQueryObject;
    
    hNtdll = LoadLibraryA("ntdll.dll");
    if (!hNtdll)
        return false;
        
    pfnNtQueryObject = (TNtQueryObject)GetProcAddress(hNtdll, "NtQueryObject");
    if (!pfnNtQueryObject)
        return false;

    status = pfnNtQueryObject(
        NULL,
        (OBJECT_INFORMATION_CLASS)ObjectAllTypesInformation,
        &dwMemSize, sizeof(dwMemSize), &dwMemSize);
    if (STATUS_INFO_LENGTH_MISMATCH != status)
        goto NtQueryObject_Cleanup;

    pMem = VirtualAlloc(NULL, dwMemSize, MEM_COMMIT, PAGE_READWRITE);
    if (!pMem)
        goto NtQueryObject_Cleanup;

    status = pfnNtQueryObject(
        (HANDLE)-1,
        (OBJECT_INFORMATION_CLASS)ObjectAllTypesInformation,
        pMem, dwMemSize, &dwMemSize);
    if (!SUCCEEDED(status))
        goto NtQueryObject_Cleanup;

    pObjectAllInfo = (POBJECT_ALL_INFORMATION)pMem;
    pObjInfoLocation = (PBYTE)pObjectAllInfo->ObjectTypeInformation;
    for(UINT i = 0; i < pObjectAllInfo->NumberOfObjects; i++)
    {

        POBJECT_TYPE_INFORMATION pObjectTypeInfo =
            (POBJECT_TYPE_INFORMATION)pObjInfoLocation;

        if (wcscmp(L"DebugObject", pObjectTypeInfo->TypeName.Buffer) == 0)
        {
            if (pObjectTypeInfo->TotalNumberOfObjects > 0)
                bDebugged = true;
            break;
        }

        // Get the address of the current entries
        // string so we can find the end
        pObjInfoLocation = (PBYTE)pObjectTypeInfo->TypeName.Buffer;

        // Add the size
        pObjInfoLocation += pObjectTypeInfo->TypeName.Length;

        // Skip the trailing null and alignment bytes
        ULONG tmp = ((ULONG)pObjInfoLocation) & -4;

        // Not pretty but it works
        pObjInfoLocation = ((PBYTE)tmp) + sizeof(DWORD);
    }

NtQueryObject_Cleanup:
    if (pMem)
        VirtualFree(pMem, 0, MEM_RELEASE);

    return bDebugged;
}
```
## 3.Exception
Các phương pháp sau đây cố ý gây ra ngoại lệ để xác minh xem hành vi tiếp theo có khác thường so với một tiến trình chạy mà không có trình gỡ lỗi hay không.
### 3.1. UnhandledExceptionFilter()
Khi một chương trình gặp 1 lỗi  (ví dụ: truy cập vùng nhớ trái phép, chia cho 0...), Windows sẽ tìm xem có ai "xử lý" lỗi này không. Nếu không có ai (trong code try-catch), nó sẽ gọi hàm `UnhandledExceptionFilter()` của hệ thống. 
-  Ta có có thể dùng hàm `SetUnhandledExceptionFilter()` để đăng ký một hàm riêng (gọi là CustomFilter).
   
 Quy tắc của Windows là:
- Nếu KHÔNG có Debugger: Khi crash, Windows sẽ gọi CustomFilter mà chương trình đã đăng ký.
- Nếu CÓ Debugger đang gắn vào: Windows sẽ không gọi CustomFilter. Thay vào đó, nó trao quyền xử lý lỗi cho Debugger.

Code C:
```cpp=
LONG UnhandledExceptionFilter(PEXCEPTION_POINTERS pExceptionInfo)
{
    PCONTEXT ctx = pExceptionInfo->ContextRecord;
    ctx->Eip += 3; // Skip \xCC\xEB\x??
    return EXCEPTION_CONTINUE_EXECUTION;
}

bool Check()
{
    bool bDebugged = true;
    SetUnhandledExceptionFilter((LPTOP_LEVEL_EXCEPTION_FILTER)UnhandledExceptionFilter);
    __asm
    {
        int 3                      // CC
        jmp near being_debugged    // EB ??
    }
    bDebugged = false;

being_debugged:
    return bDebugged;
}
```
### 3.2 RaiseException()
- Các ngoại lệ như `DBC_CONTROL_C` hay `DBG_RIPEVENT` không được qua `exception handlers` của tiến trình hiện tại và được sử dụng bởi 1 debugger. Điều này sẽ cho phép đăng kí 1 `exception handler`  bằng cách sử dụng hàm `kernel32!RaiseException()`,  kiểm tra xem quyền điều khiển có được chuyển đến trình xử lý của chúng ta hay không.
- Nếu chương trình không bị debug, exception sẽ được chuyển đến handler đã đăng ký và handler sẽ được gọi.
- Nếu chương trình đang bị debug, exception sẽ bị debugger bắt trước, khiến handler không được gọi.
Code C:
```cpp=
bool Check()
{
    __try
    {
        RaiseException(DBG_CONTROL_C, 0, 0, NULL);
        return true;
    }
    __except(DBG_CONTROL_C == GetExceptionCode()
        ? EXCEPTION_EXECUTE_HANDLER 
        : EXCEPTION_CONTINUE_SEARCH)
    {
        return false;
    }
}
```
### 3.3 Hiding Control Flow with Exception Handlers
Cách này không kiểm tra 1 debugger có tồn tại hay không, nhưng nó giúp ẩn đi luồng điều khiển của chương trình trong `exception handlers`.
-  Chương trình đăng ký một Exception Handler (bộ xử lý lỗi) tùy chỉnh (thường dùng SEH hoặc VEH).
- Gây lỗi chủ động: Chương trình cố tình thực thi một lệnh gây lỗi (ví dụ: DIV 0, truy cập vùng nhớ NULL, hoặc lệnh ngắt INT 3, INT 2D).
- Chuyển quyền điều khiển: Hệ điều hành ngắt luồng hiện tại và gọi Exception Handler đã đăng ký ở bước 1.
- Điều hướng: Trong Handler, trình xử lý tiếp theo lại tạo ra ngoại lệ tiếp theo nữa, và cứ thế tiếp diễn. Cuối cùng, chuỗi các trình xử lý này phải dẫn đến nơi mà chúng ta muốn ẩn đi.

Structured Exception Handlers(SEH):
```cpp=
#include <Windows.h>

void MaliciousEntry()
{
    // ...
}

void Trampoline2()
{
    __try
    {
        __asm int 3;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
        MaliciousEntry();
    }
}

void Trampoline1()
{
    __try 
    {
        __asm int 3;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
        Trampoline2();
    }
}

int main(void)
{
    __try
    {
        __asm int 3;
    }
    __except (EXCEPTION_EXECUTE_HANDLER) {}
    {
        Trampoline1();
    }

    return 0;
}
```
 Vectored Exception Handlers:
 ```cpp=
#include <Windows.h>

PVOID g_pLastVeh = nullptr;

void MaliciousEntry()
{
    // ...
}

LONG WINAPI ExeptionHandler2(PEXCEPTION_POINTERS pExceptionInfo)
{
    MaliciousEntry();
    ExitProcess(0);
}

LONG WINAPI ExeptionHandler1(PEXCEPTION_POINTERS pExceptionInfo)
{
    if (g_pLastVeh)
    {
        RemoveVectoredExceptionHandler(g_pLastVeh);
        g_pLastVeh = AddVectoredExceptionHandler(TRUE, ExeptionHandler2);
        if (g_pLastVeh)
            __asm int 3;
    }
    ExitProcess(0);
}


int main(void)
{
    g_pLastVeh = AddVectoredExceptionHandler(TRUE, ExeptionHandler1);
    if (g_pLastVeh)
        __asm int 3;

    return 0;
}
```
## 4.Timming
- Khi 1 tiến trình bị theo dõi bởi 1 debugger, có 1 khoảng dừng lớn giữa các lệnh. 
### 4.1 RDPMC/RDTSC
2 lệnh này cần cờ `PCE` ở trên thanh ghi `RC4`
RDPMC chỉ có thể chạy ở `kernel mode`, Khi một chương trình bị gỡ lỗi (traced), debugger thường can thiệp vào quá trình thực thi, gây ra sự khác biệt về số lượng Performance Monitoring Counter (PMC) so với khi chạy bình thường.
```cpp=
bool IsDebugged(DWORD64 qwNativeElapsed)
{
    ULARGE_INTEGER Start, End;
    __asm
    {
        xor  ecx, ecx
        rdpmc
        mov  Start.LowPart, eax
        mov  Start.HighPart, edx
    }
    // ... some work
    __asm
    {
        xor  ecx, ecx
        rdpmc
        mov  End.LowPart, eax
        mov  End.HighPart, edx
    }
    return (End.QuadPart - Start.QuadPart) > qwNativeElapsed;
}
```
- RDTSC là các câu lệnh ở `user mode`, Lệnh RDTSC đọc bộ đếm chu kỳ của CPU. Bằng cách gọi RDTSC trước và sau một đoạn mã, phần mềm có thể tính toán số chu kỳ xung nhịp (clockcycles) đã trôi qua.
```cpp=
bool IsDebugged(DWORD64 qwNativeElapsed)
{
    ULARGE_INTEGER Start, End;
    __asm
    {
        xor  ecx, ecx
        rdtsc
        mov  Start.LowPart, eax
        mov  Start.HighPart, edx
    }
    // ... some work
    __asm
    {
        xor  ecx, ecx
        rdtsc
        mov  End.LowPart, eax
        mov  End.HighPart, edx
    }
    return (End.QuadPart - Start.QuadPart) > qwNativeElapsed;
}
```
### 4.2. GetLocalTime()
- Hàm này sẽ trả về giờ địa phương(theo múi giờ máy tính).
Code C:
```cpp=
bool IsDebugged(DWORD64 qwNativeElapsed)
{
    SYSTEMTIME stStart, stEnd;
    FILETIME ftStart, ftEnd;
    ULARGE_INTEGER uiStart, uiEnd;

    GetLocalTime(&stStart);
    // ... some work
    GetLocalTime(&stEnd);

    if (!SystemTimeToFileTime(&stStart, &ftStart))
        return false;
    if (!SystemTimeToFileTime(&stEnd, &ftEnd))
        return false;

    uiStart.LowPart  = ftStart.dwLowDateTime;
    uiStart.HighPart = ftStart.dwHighDateTime;
    uiEnd.LowPart  = ftEnd.dwLowDateTime;
    uiEnd.HighPart = ftEnd.dwHighDateTime;
    return (uiEnd.QuadPart - uiStart.QuadPart) > qwNativeElapsed;
}
```
### 4.3. GetSystemTime()
Trả về giờ chuẩn quốc tế (UTC).
```cpp=
bool IsDebugged(DWORD64 qwNativeElapsed)
{
    SYSTEMTIME stStart, stEnd;
    FILETIME ftStart, ftEnd;
    ULARGE_INTEGER uiStart, uiEnd;

    GetSystemTime(&stStart);
    // ... some work
    GetSystemTime(&stEnd);

    if (!SystemTimeToFileTime(&stStart, &ftStart))
        return false;
    if (!SystemTimeToFileTime(&stEnd, &ftEnd))
        return false;

    uiStart.LowPart  = ftStart.dwLowDateTime;
    uiStart.HighPart = ftStart.dwHighDateTime;
    uiEnd.LowPart  = ftEnd.dwLowDateTime;
    uiEnd.HighPart = ftEnd.dwHighDateTime;
    return (uiEnd.QuadPart - uiStart.QuadPart) > qwNativeElapsed;
}
```
### 4.4. GetTickCount()
Trả về một số nguyên đơn giản (số mili-giây kể từ khi máy tính khởi động).
Code C:
```cpp=
bool IsDebugged(DWORD dwNativeElapsed)
{
    DWORD dwStart = GetTickCount();
    // ... some work
    return (GetTickCount() - dwStart) > dwNativeElapsed;
}
```
### 4.5. ZwGetTickCount() / KiGetTickCount()
Cả 2 hàm này chỉ được sử dụng bởi `kernel mode`
- Cơ chế giống `GetTickCount()`, `GetSystemTime()` ở user mode, Hàm `ZwGetTickCount()` đọc dữ liệu từ `KUSER_SHARED_DATA ` , chu kỳ xung nhịp của đồng hồ hệ thống cập nhật thời gian hệ thống, được lưu trữ trực tiếp trong trang này.
Code C:
```cpp=
bool IsDebugged(DWORD64 qwNativeElapsed)
{
    ULARGE_INTEGER Start, End;
    __asm
    {
        int  2ah
        mov  Start.LowPart, eax
        mov  Start.HighPart, edx
    }
    // ... some work
    __asm
    {
        int  2ah
        mov  End.LowPart, eax
        mov  End.HighPart, edx
    }
    return (End.QuadPart - Start.QuadPart) > qwNativeElapsed;
}
```
### 4.6. QueryPerformanceCounter()
Nó đếm số chu kỳ dao động của phần cứng, chính xác hơn rất nhiều so với GetTickCount (chỉ đếm mili-giây).
Code C:
```cpp=
bool IsDebugged(DWORD64 qwNativeElapsed)
{
    LARGE_INTEGER liStart, liEnd;
    QueryPerformanceCounter(&liStart);
    // ... some work
    QueryPerformanceCounter(&liEnd);
    return (liEnd.QuadPart - liStart.QuadPart) > qwNativeElapsed;
}
```
### 4.7. timeGetTime()
Hàm này không nằm trong `kernel32.dll` (nơi chứa hầu hết các hàm hệ thống cơ bản), mà nằm trong thư viện `winmm.dll` (Windows Multimedia).
Tốt hơn GetTickCount,  nhưng kém hơn `QueryPerformanceCounter`
Code C:
```cpp=
bool IsDebugged(DWORD dwNativeElapsed)
{
    DWORD dwStart = timeGetTime();
    // ... some work
    return (timeGetTime() - dwStart) > dwNativeElapsed;
}
```
## 5.Process Memory
Một tiến trình có thể kiểm tra bộ nhớ của chính nó để phát hiện sự hiện diện của debugger hoặc can thiệp vào debugger.
### 5.1 Breakpoint
#### 5.1.1. Software Breakpoints (INT3)
- Khi bạn đặt SB, Nó thay thế byte đầu tiên của lệnh đó trong bộ nhớ của tiến trình bằng một byte đặc biệt: `0xCC`, Chương trình sẽ quét bộ nhớ của chính nó để tìm sự xuất hiện của byte 0xCC. Nếu tìm thấy, nó kết luận rằng đang có debugger gắn vào.
Code C:
```cpp=
bool CheckForSpecificByte(BYTE cByte, PVOID pMemory, SIZE_T nMemorySize = 0)
{
    PBYTE pBytes = (PBYTE)pMemory; 
    for (SIZE_T i = 0; ; i++)
    {
        // Break on RET (0xC3) if we don't know the function's size
        if (((nMemorySize > 0) && (i >= nMemorySize)) ||
            ((nMemorySize == 0) && (pBytes[i] == 0xC3)))
            break;

        if (pBytes[i] == cByte)
            return true;
    }
    return false;
}

bool IsDebugged()
{
    PVOID functionsToCheck[] = {
        &Function1,
        &Function2,
        &Function3,
    };
    for (auto funcAddr : functionsToCheck)
    {
        if (CheckForSpecificByte(0xCC, funcAddr))
            return true;
    }
    return false;
}
```
#### 5.1.2. Anti-Step-Over
- Khi bạn chọn "Step Over" qua một hàm, Debugger sẽ lén đặt một Software Breakpoint (0xCC) ngay tại địa chỉ trả về (lệnh ngay sau lệnh CALL) để đợi chương trình quay lại.
- Nó sẽ tự kiểm tra địa chỉ trả về đó. Nếu thấy byte 0xCC, nó biết đang bị Debug.
##### 5.1.2.1 Direct Memory Modification
- Khi bạn dùng Debugger và nhấn Step Over, Debugger bắt buộc phải chèn lén một byte 0xCC (Software Breakpoint) vào ngay sau lệnh gọi hàm để có thể dừng lại.
- Chương trình sẽ tự đọc bộ nhớ tại địa chỉ trả về của chính nó, nếu byte đó bằng 0xCC ( INT 3 ), ta có thể ghi đè nó bằng 0x90 ( NOP )
```cpp=
#include <intrin.h>
#pragma intrinsic(_ReturnAddress)
void foo()
{
    // ...
    
    PVOID pRetAddress = _ReturnAddress();
    if (*(PBYTE)pRetAddress == 0xCC) // int 3
    {
        DWORD dwOldProtect;
        if (VirtualProtect(pRetAddress, 1, PAGE_EXECUTE_READWRITE, &dwOldProtect))
        {
            *(PBYTE)pRetAddress = 0x90; // nop
            VirtualProtect(pRetAddress, 1, dwOldProtect, &dwOldProtect);
        }
    }
    
    // ...
}
```
##### 5.1.2.2. ReadFile()
- Phương pháp này sử dụng `kernel32!ReadFile()` để vá lại mã tại địa chỉ trả về.
Chương trình dùng `ReadFile()`` để đọc chính file .exe của nó đang nằm trên ổ cứng.
Nó so sánh các byte vừa đọc được với các byte lệnh đang chạy trên RAM.
- Khi bạn đặt Breakpoint, Debugger sẽ lén sửa byte trên RAM thành 0xCC
- File trên ổ cứng vẫn giữ nguyên lệnh gốc.
=> phát hiện có debugger
```cpp=
#include <intrin.h>
#pragma intrinsic(_ReturnAddress)

void foo()
{
    // ...
    
    PVOID pRetAddress = _ReturnAddress();
    if (*(PBYTE)pRetAddress == 0xCC) // int 3
    {
        DWORD dwOldProtect, dwRead;
        CHAR szFilePath[MAX_PATH];
        HANDLE hFile;

        if (VirtualProtect(pRetAddress, 1, PAGE_EXECUTE_READWRITE, &dwOldProtect))
        {
            if (GetModuleFileNameA(NULL, szFilePath, MAX_PATH))
            {
                hFile = CreateFileA(szFilePath, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, 0, NULL);
                if (INVALID_HANDLE_VALUE != hFile)
                    ReadFile(hFile, pRetAddress, 1, &dwRead, NULL);
            }
            VirtualProtect(pRetAddress, 1, dwOldProtect, &dwOldProtect);
        }
    }
    
    // ...
}
```
##### 5.1.2.3. WriteProcessMemory()
- Tương tự phía trên nhưng dùng `kernel32!WriteProcessMemory()`
Code C:
```cpp=
#include <intrin.h>
#pragma intrinsic(_ReturnAddress)

void foo()
{
    // ...
    
    BYTE Patch = 0x90;
    PVOID pRetAddress = _ReturnAddress();
    if (*(PBYTE)pRetAddress == 0xCC)
    {
        DWORD dwOldProtect;
        if (VirtualProtect(pRetAddress, 1, PAGE_EXECUTE_READWRITE, &dwOldProtect))
        {
            WriteProcessMemory(GetCurrentProcess(), pRetAddress, &Patch, 1, NULL);
            VirtualProtect(pRetAddress, 1, dwOldProtect, &dwOldProtect);
        }
    }
    
    // ...
}
```
##### 5.1.2.4. Toolhelp32ReadProcessMemory()
- Cho phép đọc bộ nhớ của một process khác – tương tự ReadProcessMemory(). Khác ở chỗ nó là API ẩn còn ReadProcessMemory() phổ biến hơn.
- Chương trình dùng hàm này để tự đọc vùng Code của chính nó.
- Nó quét tìm sự xuất hiện của byte 0xCC
Code C
```cpp=
include <TlHelp32.h>

bool foo()
{
    // ..
    
    PVOID pRetAddress = _ReturnAddress();
    BYTE uByte;
    if (FALSE != Toolhelp32ReadProcessMemory(GetCurrentProcessId(), _ReturnAddress(), &uByte, sizeof(BYTE), NULL))
    {
        if (uByte == 0xCC)
            ExitProcess(0);
    }
    
    // ..
}
```
#### 5.1.3. Memory Breakpoints
`Memory breakpoint` dùng guard page để phát hiện truy cập bộ nhớ, sinh exception `STATUS_GUARD_PAGE_VIOLATION`. Guard page được tạo bằng cách dùng `PAGE_GUARD` trong các hàm `VirtualAlloc/VirtualProtect`.
Ta có thể lợi dụng cơ chế này, ta có thể cấp phát một vùng nhớ đệm thực thi chỉ chứa một byte 0xC3 , đại diện cho lệnh RET, đánh dấu nó guard page , đẩy địa chỉ xử lý debugger lên stack, rồi nhảy tới bộ đệm. Nếu có debugger, exception được xử lý, lệnh RET thực thi và nhảy đến địa chỉ đã đẩy ⇒ phát hiện debugger. Nếu không, exception không được xử lý và chương trình vào trình xử lý ngoại lệ.
Code C:
```cpp=
bool IsDebugged()
{
    DWORD dwOldProtect = 0;
    SYSTEM_INFO SysInfo = { 0 };

    GetSystemInfo(&SysInfo);
    PVOID pPage = VirtualAlloc(NULL, SysInfo.dwPageSize, MEM_COMMIT | MEM_RESERVE, PAGE_EXECUTE_READWRITE); 
    if (NULL == pPage)
        return false; 

    PBYTE pMem = (PBYTE)pPage;
    *pMem = 0xC3; 

    // Make the page a guard page         
    if (!VirtualProtect(pPage, SysInfo.dwPageSize, PAGE_EXECUTE_READWRITE | PAGE_GUARD, &dwOldProtect))
        return false;

    __try
    {
        __asm
        {
            mov eax, pPage
            push mem_bp_being_debugged
            jmp eax
        }
    }
    __except(EXCEPTION_EXECUTE_HANDLER)
    {
        VirtualFree(pPage, NULL, MEM_RELEASE);
        return false;
    }

mem_bp_being_debugged:
    VirtualFree(pPage, NULL, MEM_RELEASE);
    return true;
}
```
#### 5.1.4.Hardware Breakpoints
Các thanh ghi debug như  DR0, DR1, DR2, DR3  có thể truy xuất từ  threat context. Nếu chúng có giá trị 0, nghĩa là có thể 1 tiến trình  bị theo dõi bởi 1 debugger  và một điểm dừng phần cứng đã được thiết lập.
Code C
```cpp=
bool IsDebugged()
{
    CONTEXT ctx;
    ZeroMemory(&ctx, sizeof(CONTEXT)); 
    ctx.ContextFlags = CONTEXT_DEBUG_REGISTERS; 

    if(!GetThreadContext(GetCurrentThread(), &ctx))
        return false;

    return ctx.Dr0 || ctx.Dr1 || ctx.Dr2 || ctx.Dr3;
}
```
### 5.2. Other memory checks
#### 5.2.1.  NtQueryVirtualMemory()
- Khi các chương trình chạy trên Windows, để tiết kiệm RAM, các trang bộ nhớ chứa mã lệnh (code) thường được chia sẻ (Shared). Tức là nhiều chương trình cùng trỏ vào một vùng vật lý giống nhau.
- Khi có Debugger : Để Debugger hoạt động , nó bắt buộc phải sửa đổi một chút vào mã lệnh.
- Hệ điều hành thấy có sự thay đổi (ghi đè), nó sẽ ngay lập tức tạo một bản sao riêng (Copy) của trang bộ nhớ đó cho tiến trình đang chạy.
- Lúc này, trang bộ nhớ đó không còn là "Shared" nữa.
Sử dụng `NtQueryVirtualMemory` để hỏi hệ điều hành về "Working Set", Nó kiểm tra 2 thông số: `Shared` và `ShareCount`.
- Nếu trang chứa code mà lại KHÔNG có cờ Shared $\rightarrow$ Chứng tỏ đã bị copy ra riêng $\rightarrow$ Có Debugger đang đặt Software Breakpoint.
Code C:
```cpp=
bool IsDebugged()
{
#ifndef _WIN64
    NTSTATUS status;
    PBYTE pMem = nullptr;
    DWORD dwMemSize = 0;

    do
    {
        dwMemSize += 0x1000;
        pMem = (PBYTE)_malloca(dwMemSize);
        if (!pMem)
            return false;

        memset(pMem, 0, dwMemSize);
        status = ntdll::NtQueryVirtualMemory(
            GetCurrentProcess(), 
            NULL, 
            ntdll::MemoryWorkingSetList, 
            pMem, 
            dwMemSize, 
            NULL);
    } while (status == STATUS_INFO_LENGTH_MISMATCH);

    ntdll::PMEMORY_WORKING_SET_LIST pWorkingSet = (ntdll::PMEMORY_WORKING_SET_LIST)pMem;
    for (ULONG i = 0; i < pWorkingSet->NumberOfPages; i++)
    {
        DWORD dwAddr = pWorkingSet->WorkingSetList[i].VirtualPage << 0x0C;
        DWORD dwEIP = 0;
        __asm
        {
            push eax
            call $+5
            pop eax
            mov dwEIP, eax
            pop eax
        }

        if (dwAddr == (dwEIP & 0xFFFFF000))
            return (pWorkingSet->WorkingSetList[i].Shared == 0) || (pWorkingSet->WorkingSetList[i].ShareCount == 0);
    }
#endif // _WIN64
    return false;
}
```
#### 5.2.2. Detecting a function patch
- 1 cách phổ biến để phát hiện debugger là `kernel32!IsDebuggerPresent()`, 1 cách đơn giản để vượt qua là sửa giá trị thanh ghi EAX hoặc patch trực tiếp code của `kernel32!IsDebuggerPresent()`.
- Thay vì tìm breakpoint trong bộ nhớ, ta có thể kiểm tra xem hàm IsDebuggerPresent() có bị sửa đổi không bằng cách đọc các byte đầu tiên của hàm này và so sánh với cùng hàm đó từ các tiến trình khác.
- Dù có bật ASLR, thư viện của Windows vẫn được nạp ở cùng địa chỉ cơ sở (base address) cho tất cả tiến trình trong cùng một phiên làm việc (trừ khi reboot).
Code C:
```cpp=
bool IsDebuggerPresent()
{
    HMODULE hKernel32 = GetModuleHandleA("kernel32.dll");
    if (!hKernel32)
        return false;

    FARPROC pIsDebuggerPresent = GetProcAddress(hKernel32, "IsDebuggerPresent");
    if (!pIsDebuggerPresent)
        return false;

    HANDLE hSnapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (INVALID_HANDLE_VALUE == hSnapshot)
        return false;

    PROCESSENTRY32W ProcessEntry;
    ProcessEntry.dwSize = sizeof(PROCESSENTRY32W);

    if (!Process32FirstW(hSnapshot, &ProcessEntry))
        return false;

    bool bDebuggerPresent = false;
    HANDLE hProcess = NULL;
    DWORD dwFuncBytes = 0;
    const DWORD dwCurrentPID = GetCurrentProcessId();
    do
    {
        __try
        {
            if (dwCurrentPID == ProcessEntry.th32ProcessID)
                continue;

            hProcess = OpenProcess(PROCESS_ALL_ACCESS, FALSE, ProcessEntry.th32ProcessID);
            if (NULL == hProcess)
                continue;

            if (!ReadProcessMemory(hProcess, pIsDebuggerPresent, &dwFuncBytes, sizeof(DWORD), NULL))
                continue;

            if (dwFuncBytes != *(PDWORD)pIsDebuggerPresent)
            {
                bDebuggerPresent = true;
                break;
            }
        }
        __finally
        {
            if (hProcess)
                CloseHandle(hProcess);
        }
    } while (Process32NextW(hSnapshot, &ProcessEntry));

    if (hSnapshot)
        CloseHandle(hSnapshot);
    return bDebuggerPresent;
}
```
#### 5.2.3. Patch ntdll!DbgBreakPoint()
Hàm này được gọi khi debugger gắn vào một tiến trình đang chạy. Nó cho phép debugger giành quyền kiểm soát vì một ngoại lệ được đưa ra mà nó có thể chặn lại. Nếu chúng ta xóa điểm dừng bên trong `ntdll!DbgBreakPoint()` , debugger sẽ không dừng lại và luồng sẽ thoát.
Code C:
```cpp=
void Patch_DbgBreakPoint()
{
    HMODULE hNtdll = GetModuleHandleA("ntdll.dll");
    if (!hNtdll)
        return;

    FARPROC pDbgBreakPoint = GetProcAddress(hNtdll, "DbgBreakPoint");
    if (!pDbgBreakPoint)
        return;

    DWORD dwOldProtect;
    if (!VirtualProtect(pDbgBreakPoint, 1, PAGE_EXECUTE_READWRITE, &dwOldProtect))
        return;

    *(PBYTE)pDbgBreakPoint = (BYTE)0xC3; // ret
}
```
#### 5.2.4. Patch ntdll!DbgUiRemoteBreakin()
- Khi 1 debugger gọi `kernel32!DebugActiveProcess()`, nó sẽ cũng gọi `ntdll!DbgUiRemoteBreakin()`. Để ngăn debugger gắn vào tiến trình, ta cần patch `ntdll!DbgUiRemoteBreakin()` để gọi `kernel32!TerminateProcess()`, nhằm kết thúc tiến trình ngay lập tức.
Code C:
```cpp=
#pragma pack(push, 1)
    struct DbgUiRemoteBreakinPatch
    {
        WORD  push_0;
        BYTE  push;
        DWORD CurrentPorcessHandle;
        BYTE  mov_eax;
        DWORD TerminateProcess;
        WORD  call_eax;
    };
#pragma pack(pop)

void Patch_DbgUiRemoteBreakin()
{
    HMODULE hNtdll = GetModuleHandleA("ntdll.dll");
    if (!hNtdll)
        return;

    FARPROC pDbgUiRemoteBreakin = GetProcAddress(hNtdll, "DbgUiRemoteBreakin");
    if (!pDbgUiRemoteBreakin)
        return;

    HMODULE hKernel32 = GetModuleHandleA("kernel32.dll");
    if (!hKernel32)
        return;

    FARPROC pTerminateProcess = GetProcAddress(hKernel32, "TerminateProcess");
    if (!pTerminateProcess)
        return;

    DbgUiRemoteBreakinPatch patch = { 0 };
    patch.push_0 = '\x6A\x00';
    patch.push = '\x68';
    patch.CurrentPorcessHandle = 0xFFFFFFFF;
    patch.mov_eax = '\xB8';
    patch.TerminateProcess = (DWORD)pTerminateProcess;
    patch.call_eax = '\xFF\xD0';

    DWORD dwOldProtect;
    if (!VirtualProtect(pDbgUiRemoteBreakin, sizeof(DbgUiRemoteBreakinPatch), PAGE_READWRITE, &dwOldProtect))
        return;

    ::memcpy_s(pDbgUiRemoteBreakin, sizeof(DbgUiRemoteBreakinPatch),
        &patch, sizeof(DbgUiRemoteBreakinPatch));
    VirtualProtect(pDbgUiRemoteBreakin, sizeof(DbgUiRemoteBreakinPatch), dwOldProtect, &dwOldProtect);
}
```
#### 5.2.5. Performing Code Checksums
- Kiểm tra checksum code là cách hiệu quả để phát hiện debugger, khi đặt breakpoint, sửa code sẽ làm thay đổi các byte của chương trình -> checksum lệch -> phát hiện debugger.
Code C:
```cpp=
PVOID g_pFuncAddr;
DWORD g_dwFuncSize;
DWORD g_dwOriginalChecksum;

static void VeryImportantFunction()
{
    // ...
}

static DWORD WINAPI ThreadFuncCRC32(LPVOID lpThreadParameter)
{
    while (true)
    {
        if (CRC32((PBYTE)g_pFuncAddr, g_dwFuncSize) != g_dwOriginalChecksum)
            ExitProcess(0);
        Sleep(10000);
    }
    return 0;
}

size_t DetectFunctionSize(PVOID pFunc)
{
    PBYTE pMem = (PBYTE)pFunc;
    size_t nFuncSize = 0;
    do
    {
        ++nFuncSize;
    } while (*(pMem++) != 0xC3);
    return nFuncSize;
}

int main()
{
    g_pFuncAddr = (PVOID)&VeryImportantFunction;
    g_dwFuncSize = DetectFunctionSize(g_pFuncAddr);
    g_dwOriginalChecksum = CRC32((PBYTE)g_pFuncAddr, g_dwFuncSize);
    
    HANDLE hChecksumThread = CreateThread(NULL, NULL, ThreadFuncCRC32, NULL, NULL, NULL);
    
    // ...
    
    return 0;
}
```
## 6.Assembly instructions
- Những kỹ thuật sau phát hiện debugger dựa trên cách CPU hoạt động trên 1 số lệnh cụ thể.
### 6.1. INT 3
Lệnh `INT3` được sử dụng như 1 `software breakpoint`.
Khi có `INT3` , ngoại lệ `EXCEPTION_BREAKPOINT (0x80000003)` được gọi ,Exception được chuyển cho process hiện tại. Nếu chương trình có `__try/__except` hoặc handler → `handler` sẽ xử lý
=> Nếu có debugger: Debugger bắt exception trước khi chương trình nhận được=>  Debugger xử lý breakpoint => Exception có thể không đến được exception handler của chương trình => Phát hiện debugger
Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        __asm int 3;
        return true;
    }
    __except(EXCEPTION_EXECUTE_HANDLER)
    {
        return false;
    }
}
```
### 6.2. INT 2D
- Tương tự `INT3`, nó cũng gọi `EXCEPTION_BREAKPOINT`.
- Nhưng với `INT 2D`, nó sử dụng `EIP` như 1 là ` exception address` và tăng `EIP`, nếu `EAX = 1,3,4` trên các pb `Windows`, 5 trên win vista, `exception address` sẽ tăng 1.
- Lệnh này có thể gây ra sự cố cho một số debugger vì sau khi phát hiện lỗi EIP , byte tiếp theo sau lệnh INT2D sẽ bị bỏ qua và quá trình thực thi có thể tiếp tục từ lệnh bị lỗi.
Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        __asm xor eax, eax;
        __asm int 0x2d;
        __asm nop;
        return true;
    }
    __except(EXCEPTION_EXECUTE_HANDLER)
    {
        return false;
    }
}
```
### 6.3. DebugBreak
- `DebugBreak()`là một hàm API của Windows, bản chất nó gọi lệnh INT 3 để tạo ra một ngoại lệ.
- Nó sẽ gói hàm này trong một khối xử lý lỗi `(__try / __except)` , nếu có debugger , `DebugBreak()` sẽ gây ra lỗi , Debugger dừng chương trình lại hoặc không chuyển lỗi xuống cho khối `__except` ->  Code trong `__except` KHÔNG được chạy $\rightarrow$ Phát hiện có Debugger.
Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        DebugBreak();
    }
    __except(EXCEPTION_BREAKPOINT)
    {
        return false;
    }
    
    return true;
}
```
### 6.4. ICE
- Là 1 lệnh không có tài liệu chính thức của INTEL, opcode của nó là `0xF1`, 
- Nếu lệnh ICE được thực thi, ngoại lệ `EXCEPTION_SINGLE_STEP ( 0x80000004 )` sẽ được đưa ra.
- Khi không có Debugger: Khi gặp lệnh ICE, chương trình bị lỗi `SINGLE_STEP`. Hệ điều hành sẽ gọi `Exception Handler` của chương trình.
- Khi có debugger : Debugger thường dùng chế độ "Single Step" để chạy từng dòng lệnh. Khi gặp lệnh ICE, nó cũng sinh ra lỗi `SINGLE_STEP` , debugger tưởng đây là do nó làm => ghi đè lên của chương trình => `exception handler` không được gọi -> phát hiện debugger.
Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        __asm __emit 0xF1;
        return true;
    }
    __except(EXCEPTION_EXECUTE_HANDLER)
    {
        return false;
    }
}
```
### 6.5. Stack Segment Register
- 1 thủ thuật sử dụng các lệnh assembly sau:
```asm=
push ss 
pop ss 
pushf
```
- Debugger muốn chạy từng dòng lệnh thì bắt buộc phải bật cờ Trap Flag (TF) lên mức 1.
- Lệnh `pop ss` có tính năng đặc biệt là "hoãn ngắt". Nó ép CPU phải chạy thêm lệnh tiếp theo (pushf) ngay lập tức mà không cho Debugger kịp can thiệp hay xóa cờ TF.
- Lệnh pushf sẽ bê nguyên trạng thái các thanh ghi cờ lúc đó ném vào Stack.
- Chương trình chỉ cần kiểm tra giá trị vừa đẩy vào Stack. Nếu thấy cờ Trap Flag đang bật => Phát hiện debugger.
Code C:
```cpp=
bool IsDebugged()
{
    bool bTraced = false;

    __asm
    {
        push ss
        pop ss
        pushf
        test byte ptr [esp+1], 1
        jz movss_not_being_debugged
    }

    bTraced = true;

movss_not_being_debugged:
    // restore stack
    __asm popf;

    return bTraced;
}
```
### 6.6. Instruction Counting
Kỹ thuật này lợi dụng debugger xử lí ` EXCEPTION_SINGLE_STEP`
- Hardware Breakpoints: Chương trình sẽ đặt Hardware Breakpoint lên từng lệnh trong một chuỗi lệnh xác định trước (thường là một chuỗi lệnh NOP).
- Khi CPU thực thi một lệnh có gắn Hardware Breakpoint, nó sẽ sinh ra ngoại lệ `EXCEPTION_SINGLE_STEP`
- Trong handler, ta:
Tăng `EAX` làm bộ đếm instruction.
Tăng `EIP` để nhảy đến instruction tiếp theo.
- Sau `N` lệnh, nếu `EAX` khác N => phát hiện debugger.
CodeC:
```cpp=
#include "hwbrk.h"

static LONG WINAPI InstructionCountingExeptionHandler(PEXCEPTION_POINTERS pExceptionInfo)
{
    if (pExceptionInfo->ExceptionRecord->ExceptionCode == EXCEPTION_SINGLE_STEP)
    {
        pExceptionInfo->ContextRecord->Eax += 1;
        pExceptionInfo->ContextRecord->Eip += 1;
        return EXCEPTION_CONTINUE_EXECUTION;
    }
    return EXCEPTION_CONTINUE_SEARCH;
}

__declspec(naked) DWORD WINAPI InstructionCountingFunc(LPVOID lpThreadParameter)
{
    __asm
    {
        xor eax, eax
        nop
        nop
        nop
        nop
        cmp al, 4
        jne being_debugged
    }

    ExitThread(FALSE);

being_debugged:
    ExitThread(TRUE);
}

bool IsDebugged()
{
    PVOID hVeh = nullptr;
    HANDLE hThread = nullptr;
    bool bDebugged = false;

    __try
    {
        hVeh = AddVectoredExceptionHandler(TRUE, InstructionCountingExeptionHandler);
        if (!hVeh)
            __leave;

        hThread = CreateThread(0, 0, InstructionCountingFunc, NULL, CREATE_SUSPENDED, 0);
        if (!hThread)
            __leave;

        PVOID pThreadAddr = &InstructionCountingFunc;
        // Fix thread entry address if it is a JMP stub (E9 XX XX XX XX)
        if (*(PBYTE)pThreadAddr == 0xE9)
            pThreadAddr = (PVOID)((DWORD)pThreadAddr + 5 + *(PDWORD)((PBYTE)pThreadAddr + 1));

        for (auto i = 0; i < m_nInstructionCount; i++)
            m_hHwBps[i] = SetHardwareBreakpoint(
                hThread, HWBRK_TYPE_CODE, HWBRK_SIZE_1, (PVOID)((DWORD)pThreadAddr + 2 + i));

        ResumeThread(hThread);
        WaitForSingleObject(hThread, INFINITE);

        DWORD dwThreadExitCode;
        if (TRUE == GetExitCodeThread(hThread, &dwThreadExitCode))
            bDebugged = (TRUE == dwThreadExitCode);
    }
    __finally
    {
        if (hThread)
            CloseHandle(hThread);

        for (int i = 0; i < 4; i++)
        {
            if (m_hHwBps[i])
                RemoveHardwareBreakpoint(m_hHwBps[i]);
        }

        if (hVeh)
            RemoveVectoredExceptionHandler(hVeh);
    }

    return bDebugged;
}
```
### 6.7. POPF and Trap Flag
Chương trình sử dụng chuỗi lệnh `pushf` (đẩy cờ vào Stack), sửa bit `Trap Flag (TF)` thành 1, rồi dùng `popf` (lấy từ Stack ra) để ép CPU bật chế độ `Single Step`. Ngay sau lệnh tiếp theo, CPU sẽ sinh ra ngoại lệ `EXCEPTION_SINGLE_STEP`.
- Bình thường: Ngoại lệ này được chuyển đến `Exception Handler` do chương trình đăng ký.
- Bị Debug: Debugger sẽ chặn và tiêu thụ ngoại lệ này (vì nhầm lẫn đó là tính năng debug của chính nó). Do đó, Trình xử lý ngoại lệ của chương trình không được gọi.
Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        __asm
        {
            pushfd
            mov dword ptr [esp], 0x100
            popfd
            nop
        }
        return true;
    }
    __except(GetExceptionCode() == EXCEPTION_SINGLE_STEP
        ? EXCEPTION_EXECUTE_HANDLER
        : EXCEPTION_CONTINUE_EXECUTION)
    {
        return false;
    }
}
```
### 6.8. Instruction Prefixes
- Lợi dụng cách debugger (ví dụ OllyDbg) xử lý các instruction prefixes (tiền tố lệnh)
- Chương trình chèn một byte tiền tố (ví dụ 0xF3) ngay trước một lệnh gây ngoại lệ (ví dụ INT 1). Mã này được đặt trong một khối try...except (SEH).
- Môi trường có Debugger (OllyDbg): Khi người dùng thực hiện thao tác "Step" (chạy từng bước) vào byte 0xF3:
    - Debugger sẽ bỏ qua tiền tố này và xử lý lệnh sai lệch.
    - Hệ quả là ngoại lệ không được kích hoạt hoặc không được chuyển đến trình xử lý lỗi.
    - Luồng thực thi sẽ trôi tuột xuống cuối khối `try` thay vì nhảy vào khối `except`

Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        // 0xF3 0x64 disassembles as PREFIX REP:
        __asm __emit 0xF3
        __asm __emit 0x64
        // One byte INT 1
        __asm __emit 0xF1
        return true;
    }
    __except(EXCEPTION_EXECUTE_HANDLER)
    {
        return false;
    }
}
```
## 7. Interative check
"Direct debugger interaction" — những kỹ thuật này cho phép tiến trình đang chạy (running process) tự điều khiển một giao diện người dùng (user interface) hoặc tương tác trực tiếp với tiến trình cha (parent process) của nó, nhằm phát hiện ra các điểm bất thường, không nhất quán vốn chỉ xảy ra khi tiến trình đó bị gỡ lỗi (debugged).
### 7.1 Self-Debugging
Có ít nhất 3 hàm sau để gẵn vào 1 tiến trình đang chạy như là 1 debugger:
- kernel32!DebugActiveProcess()
- ntdll!DbgUiDebugActiveProcess()
- ntdll!NtDebugActiveProcess() 
Vì chỉ có 1 debugger được gắn vào 1 thời điểm, việc không thể gắn cho thấy có 1 debugger.
Code C:
```cpp=
#define EVENT_SELFDBG_EVENT_NAME L"SelfDebugging"

bool IsDebugged()
{
    WCHAR wszFilePath[MAX_PATH], wszCmdLine[MAX_PATH];
    STARTUPINFO si = { sizeof(si) };
    PROCESS_INFORMATION pi;
    HANDLE hDbgEvent;

    hDbgEvent = CreateEventW(NULL, FALSE, FALSE, EVENT_SELFDBG_EVENT_NAME);
    if (!hDbgEvent)
        return false;

    if (!GetModuleFileNameW(NULL, wszFilePath, _countof(wszFilePath)))
        return false;

    swprintf_s(wszCmdLine, L"%s %d", wszFilePath, GetCurrentProcessId());
    if (CreateProcessW(NULL, wszCmdLine, NULL, NULL, FALSE, 0, NULL, NULL, &si, &pi))
    {
        WaitForSingleObject(pi.hProcess, INFINITE);
        CloseHandle(pi.hProcess);
        CloseHandle(pi.hThread);

        return WAIT_OBJECT_0 == WaitForSingleObject(hDbgEvent, 0);
    }

    return false;
}

bool EnableDebugPrivilege() 
{
    bool bResult = false;
    HANDLE hToken = NULL;
    DWORD ec = 0;

    do
    {
        if (!OpenProcessToken(GetCurrentProcess(), TOKEN_ADJUST_PRIVILEGES, &hToken))
            break;

        TOKEN_PRIVILEGES tp; 
        tp.PrivilegeCount = 1;
        if (!LookupPrivilegeValue(NULL, SE_DEBUG_NAME, &tp.Privileges[0].Luid))
            break;

        tp.Privileges[0].Attributes = SE_PRIVILEGE_ENABLED;
        if( !AdjustTokenPrivileges( hToken, FALSE, &tp, sizeof(tp), NULL, NULL))
            break;

        bResult = true;
    }
    while (0);

    if (hToken) 
        CloseHandle(hToken);

    return bResult;
}

int main(int argc, char **argv)
{
    if (argc < 2)
    {        
        if (IsDebugged())
            ExitProcess(0);
    }
    else
    {
        DWORD dwParentPid = atoi(argv[1]);
        HANDLE hEvent = OpenEventW(EVENT_MODIFY_STATE, FALSE, EVENT_SELFDBG_EVENT_NAME);
        if (hEvent && EnableDebugPrivilege())
        {
            if (FALSE == DebugActiveProcess(dwParentPid))
                SetEvent(hEvent);
            else
                DebugActiveProcessStop(dwParentPid);
        }
        ExitProcess(0);
    }
    
    // ...
    
    return 0;
}
```
### 7.2. GenerateConsoleCtrlEvent()
Kỹ thuật này khai thác sự khác biệt trong cách Windows xử lý tín hiệu ngắt console (Ctrl+C hoặc Ctrl+Break) khi có và không có Debugger.
- Chương trình gọi hàm `GenerateConsoleCtrlEvent()` để tự gửi một tín hiệu Ctrl+C hoặc Ctrl+Break cho chính nó.
- Khi tiến trình đang bị Debug, hệ thống sẽ chuyển tín hiệu Ctrl+C thành một ngoại lệ đặc biệt có mã là `DBG_CONTROL_C (0x40010005)`.
- Chương trình thiết lập một bộ xử lý ngoại lệ (Exception Handler - sử dụng khối __try / __except).
=> khi thấy `DBG_CONTROL_C ` => bắt được debugger
Code C
```cpp=
bool g_bDebugged{ false };
std::atomic<bool> g_bCtlCCatched{ false };

static LONG WINAPI CtrlEventExeptionHandler(PEXCEPTION_POINTERS pExceptionInfo)
{
    if (pExceptionInfo->ExceptionRecord->ExceptionCode == DBG_CONTROL_C)
    {
        g_bDebugged = true;
        g_bCtlCCatched.store(true);
    }
    return EXCEPTION_CONTINUE_EXECUTION;
}

static BOOL WINAPI CtrlHandler(DWORD fdwCtrlType)
{
    switch (fdwCtrlType)
    {
    case CTRL_C_EVENT:
        g_bCtlCCatched.store(true);
        return TRUE;
    default:
        return FALSE;
    }
}

bool IsDebugged()
{
    PVOID hVeh = nullptr;
    BOOL bCtrlHadnlerSet = FALSE;

    __try
    {
        hVeh = AddVectoredExceptionHandler(TRUE, CtrlEventExeptionHandler);
        if (!hVeh)
            __leave;

        bCtrlHadnlerSet = SetConsoleCtrlHandler(CtrlHandler, TRUE);
        if (!bCtrlHadnlerSet)
            __leave;

        GenerateConsoleCtrlEvent(CTRL_C_EVENT, 0);
        while (!g_bCtlCCatched.load())
            ;
    }
    __finally
    {
        if (bCtrlHadnlerSet)
            SetConsoleCtrlHandler(CtrlHandler, FALSE);

        if (hVeh)
            RemoveVectoredExceptionHandler(hVeh);
    }

    return g_bDebugged;
}
```
### 7.3. BlockInput()
- Hàm `user32!BlockInput()` có thể chặn việc sử dụng chuột và bàn phím. Ở Win Vista và các phiên bản cao hơn, được gọi là `administrator privileges`.
- 1 số tool chặn `user32!BlockInput()`,Cách phát hiện hook:
+ Theo thiết kế, BlockInput(TRUE) chỉ cho phép lock đầu vào một lần; lần gọi thứ hai sẽ trả về FALSE.
+ Nếu cả hai lần gọi đều trả về TRUE, rất có thể hàm này đã bị hook ––> debugger detect.
Code C:
```cpp=
bool IsHooked ()
{
    BOOL bFirstResult = FALSE, bSecondResult = FALSE;
    __try
    {
        bFirstResult = BlockInput(TRUE);
        bSecondResult = BlockInput(TRUE);
    }
    __finally
    {
        BlockInput(FALSE);
    }
    return bFirstResult && bSecondResult;
}
```

### 7.4. NtSetInformationThread()
Hàm `ntdll!NtSetInformationThread()` dùng để ẩn luồng từ 1 debugger với `THREAD_INFORMATION_CLASS::ThreadHideFromDebugger (0x11)`.
- Khi một luồng (thread) gọi hàm này với tham số 0x11, hệ điều hành sẽ ngừng gửi các sự kiện debug (debug events) liên quan đến luồng đó tới Debugger.
- : Luồng này vẫn tiếp tục chạy và thực thi mã lệnh, nhưng Debugger hoàn toàn mất kiểm soát đối với nó. Luồng này thường được dùng để chạy ngầm các tác vụ kiểm tra an ninh (checksum, check flags...) mà Debugger không hay biết.
- Nếu trong luồng đã bị ẩn này có chứa một Breakpoint (do người dùng đặt hoặc có sẵn trong code), khi CPU chạy đến đó, nó sẽ sinh ra ngoại lệ.
- Do luồng đã bị ngắt khỏi Debugger, ngoại lệ này không được gửi đến Debugger để xử lý.
=> Tiến trình sẽ bị Crash (đóng đột ngột) và Debugger sẽ bị Treo (Stuck).
Code C:
```cpp=
#define NtCurrentThread ((HANDLE)-2)

bool AntiDebug()
{
    NTSTATUS status = ntdll::NtSetInformationThread(
        NtCurrentThread, 
        ntdll::THREAD_INFORMATION_CLASS::ThreadHideFromDebugger, 
        NULL, 
        0);
    return status >= 0;
}
```
### 7.5. EnumWindows() and SuspendThread()
- Kỹ thuật này nhằm mục đích vô hiệu hóa Debugger bằng cách treo (suspend) luồng chính của tiến trình cha (Parent Process) – thường chính là Debugger đã khởi chạy chương trình.
- Chương trình sử dụng hàm `EnumWindows()` hoặc `EnumThreadWindows()` để tìm `top-level windows`
- Sử dụng `GetWindowThreadProcessId()` để lấy PID của nó
- so sánh PID này với PID của tiến trình cha (Parent Process ID) để tìm ra cửa sổ giao diện chính của tiến trình cha.
- Dùng `GetWindowTextW()` để lấy title, Nếu tiêu đề khớp với danh sách đen (chứa tên các debugger), chương trình gọi hàm `SuspendThread()` (từ kernel32) hoặc `NtSuspendThread()` (từ ntdll) nhắm vào luồng sở hữu cửa sổ đó.
Code C:
```cpp=
DWORD g_dwDebuggerProcessId = -1;

BOOL CALLBACK EnumWindowsProc(HWND hwnd, LPARAM lParam)
{
    DWORD dwProcessId = *(PDWORD)lParam;

    DWORD dwWindowProcessId;
    GetWindowThreadProcessId(hwnd, &dwWindowProcessId);

    if (dwProcessId == dwWindowProcessId)
    {
        std::wstring wsWindowTitle{ string_heper::ToLower(std::wstring(GetWindowTextLengthW(hwnd) + 1, L'\0')) };
        GetWindowTextW(hwnd, &wsWindowTitle[0], wsWindowTitle.size());

        if (string_heper::FindSubstringW(wsWindowTitle, L"dbg") || 
            string_heper::FindSubstringW(wsWindowTitle, L"debugger"))
        {
            g_dwDebuggerProcessId = dwProcessId;
            return FALSE;
        }
        return FALSE;
    }

    return TRUE;
}

bool IsDebuggerProcess(DWORD dwProcessId) const
{
    EnumWindows(EnumWindowsProc, reinterpret_cast<LPARAM>(&dwProcessId));
    return g_dwDebuggerProcessId == dwProcessId;
}

bool SuspendDebuggerThread()
{
    THREADENTRY32 ThreadEntry = { 0 };
    ThreadEntry.dwSize = sizeof(THREADENTRY32);

    DWORD dwParentProcessId = process_helper::GetParentProcessId(GetCurrentProcessId());
    if (-1 == dwParentProcessId)
        return false;

    HANDLE hSnapshot = CreateToolhelp32Snapshot(TH32CS_SNAPTHREAD, dwParentProcessId);
    if(Thread32First(hSnapshot, &ThreadEntry))
    {
        do
        {
            if ((ThreadEntry.th32OwnerProcessID == dwParentProcessId) && IsDebuggerProcess(dwParentProcessId))
            {
                HANDLE hThread = OpenThread(THREAD_SUSPEND_RESUME, FALSE, ThreadEntry.th32ThreadID);
                if (hThread)
                    SuspendThread(hThread);
                break;
            }
        } while(Thread32Next(hSnapshot, &ThreadEntry));
    }

    if (hSnapshot)
        CloseHandle(hSnapshot);

    return false;
}
```
### 7.6. SwitchDesktop()
Kỹ thuật này lợi dụng cơ chế hỗ trợ nhiều desktop trong cùng một phiên làm việc (Session) của Windows để cô lập Debugger.
-  Chuyển đổi Desktop: Chương trình thực thi lệnh để chuyển Desktop đang hoạt động (Active Desktop) sang một Desktop khác.
-  Khi Desktop mới được kích hoạt, toàn bộ cửa sổ thuộc Desktop cũ sẽ bị ẩn đi. Vì Debugger đang chạy trên Desktop cũ, giao diện của nó sẽ biến mất khỏi tầm nhìn của người dùng, cũng như chuột và bàn phím bị vô hiệu hóa.
Code C:
```cpp=
BOOL Switch()
{
    HDESK hNewDesktop = CreateDesktopA(
        m_pcszNewDesktopName, 
        NULL, 
        NULL, 
        0, 
        DESKTOP_CREATEWINDOW | DESKTOP_WRITEOBJECTS | DESKTOP_SWITCHDESKTOP, 
        NULL);
    if (!hNewDesktop)
        return FALSE;

    return SwitchDesktop(hNewDesktop);
}
```
### 7.7. OutputDebugString()
Kỹ thuật này đã lỗi thời (deprecated) và chỉ hoạt động hiệu quả trên các phiên bản Windows cũ hơn Windows Vista (ví dụ: XP, 2000).
Nếu chương trình không bị debug, khi gọi tới kernel32!OutputDebugString thì lỗi sẽ xảy ra. Vậy không có lỗi đồng nghĩa với việc có debugger.
Code C:
```cpp=
bool IsDebugged()
{
    if (IsWindowsVistaOrGreater())
        return false;

    DWORD dwLastError = GetLastError();
    OutputDebugString(L"AntiDebug_OutputDebugString_v1");
    return GetLastError() != dwLastError;
}
```
```cpp=
bool IsDebugged()
{
    if (IsWindowsVistaOrGreater())
        return false;

    DWORD dwErrVal = 0x666; 
    SetLastError(dwErrVal);
    OutputDebugString(L"AntiDebug_OutputDebugString_v2");
    return GetLastError() != dwErrVal;
}
```
## 8.Misc
### 8.1.1. FindWindow()
Kỹ thuật này phát hiện sự hiện diện của Debugger bằng cách tìm kiếm các cửa sổ đang hoạt động trên hệ thống dựa trên Tên lớp (Window Class) hoặc Tiêu đề cửa sổ (Window Name).
- sử dụng các hàm như `FindWindowA/W` hoặc `FindWindowExA/W` tìm các `window class` hay `window Name` của các debugger
- Nếu hàm trả về một HWND (Handle Window) khác NULL, chương trình xác định rằng công cụ Debugger đó đang chạy trên hệ thống.
Code C:
```cpp=
const std::vector<std::string> vWindowClasses = {
    "antidbg",
    "ID",               // Immunity Debugger
    "ntdll.dll",        // peculiar name for a window class
    "ObsidianGUI",
    "OLLYDBG",
    "Rock Debugger",
    "SunAwtFrame",
    "Qt5QWindowIcon"
    "WinDbgFrameClass", // WinDbg
    "Zeta Debugger",
};

bool IsDebugged()
{
    for (auto &sWndClass : vWindowClasses)
    {
        if (NULL != FindWindowA(sWndClass.c_str(), NULL))
            return true;
    }
    return false;
}
```
### 8.2. Parent Process Check
- Thông thường, 1 tiến trình ở chế độ người dùng được bắt đầu bằng double-clicking ở icon, tiến trình cha (Parent Process) của nó sẽ là explorer.exe (Shell process).
- Nếu chương trình được khởi chạy bởi Debugger, tiến trình cha sẽ là chính Debugger đó.
=> so sánh 2 cái.
#### 8.2.1. NtQueryInformationProcess()
- Lấy PID chuẩn của hệ thống: sử dụng `GetShellWindow` và `GetWindowThreadProcessId` để lấy Process ID (PID) của `explorer.exe`.
- Lấy PID của tiến trình cha hiện tại: Code sử dụng `NtQueryInformationProcess` với lớp `ProcessBasicInformation` để truy xuất trường `InheritedFromUniqueProcessId`.
- nếu 2 PID trên khác nhau -> có thể có debugger.
Code C:
```cpp=
bool IsDebugged()
{
    HWND hExplorerWnd = GetShellWindow();
    if (!hExplorerWnd)
        return false;

    DWORD dwExplorerProcessId;
    GetWindowThreadProcessId(hExplorerWnd, &dwExplorerProcessId);

    ntdll::PROCESS_BASIC_INFORMATION ProcessInfo;
    NTSTATUS status = ntdll::NtQueryInformationProcess(
        GetCurrentProcess(),
        ntdll::PROCESS_INFORMATION_CLASS::ProcessBasicInformation,
        &ProcessInfo,
        sizeof(ProcessInfo),
        NULL);
    if (!NT_SUCCESS(status))
        return false;

    return (DWORD)ProcessInfo.InheritedFromUniqueProcessId != dwExplorerProcessId;
}
```
#### 8.2.2. CreateToolhelp32Snapshot()
- Giống trên, khác các sử dụng `kernel32!CreateToolhelp32Snapshot()` và `kernel32!Process32Next()` để lấy PID.
Code C:
```cpp=
DWORD GetParentProcessId(DWORD dwCurrentProcessId)
{
    DWORD dwParentProcessId = -1;
    PROCESSENTRY32W ProcessEntry = { 0 };
    ProcessEntry.dwSize = sizeof(PROCESSENTRY32W);

    HANDLE hSnapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if(Process32FirstW(hSnapshot, &ProcessEntry))
    {
        do
        {
            if (ProcessEntry.th32ProcessID == dwCurrentProcessId)
            {
                dwParentProcessId = ProcessEntry.th32ParentProcessID;
                break;
            }
        } while(Process32NextW(hSnapshot, &ProcessEntry));
    }

    CloseHandle(hSnapshot);
    return dwParentProcessId;
}

bool IsDebugged()
{
    bool bDebugged = false;
    DWORD dwParentProcessId = GetParentProcessId(GetCurrentProcessId());

    PROCESSENTRY32 ProcessEntry = { 0 };
    ProcessEntry.dwSize = sizeof(PROCESSENTRY32W);

    HANDLE hSnapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if(Process32First(hSnapshot, &ProcessEntry))
    {
        do
        {
            if ((ProcessEntry.th32ProcessID == dwParentProcessId) &&
                (strcmp(ProcessEntry.szExeFile, "explorer.exe")))
            {
                bDebugged = true;
                break;
            }
        } while(Process32Next(hSnapshot, &ProcessEntry));
    }

    CloseHandle(hSnapshot);
    return bDebugged;
}
```
### 8.3. Selectors
Phương pháp này dựa trên tính bất ổn định của các thanh ghi đoạn (Segment Selectors: CS, DS, SS, FS, GS) khi một ngoại lệ (exception) xảy ra trong môi trường Windows.
- Trạng thái bình thường: Các giá trị Selector được coi là ổn định trong quá trình thực thi của một luồng.
- Trạng thái khi Debug: Khi debugger đang hoạt động và thực hiện chế độ chạy từng bước (Single-step), CPU sẽ kích hoạt một ngoại lệ SINGLE_STEP sau mỗi lệnh.
- Cơ chế của OS: Khi một ngoại lệ xảy ra (bao gồm cả SINGLE_STEP do debugger hoặc INT 3), Kernel sẽ lưu ngữ cảnh (context) hiện tại và chuyển sang trình xử lý ngoại lệ. Trong quá trình này, Windows có xu hướng đặt lại (restore/sanitize) các thanh ghi đoạn về giá trị mặc định (thường là null selector hoặc flat segment) để đảm bảo tính ổn định của hệ thống trước khi trả quyền điều khiển.
- Đoạn mã C++ (IsTraced) sau sử dụng logic phức tạp để xử lý vấn đề "Thread-switch" (chuyển ngữ cảnh luồng).
- Một sự kiện chuyển luồng (Thread-switch) cũng hoạt động giống như một ngoại lệ: nó làm các Selector (đặc biệt là FS/GS với giá trị thấp) bị reset về 0. Điều này tạo ra dương tính giả (False Positive) – chương trình tưởng lầm là đang bị debug trong khi thực tế chỉ là do OS chuyển luồng.
Code C:
```cpp=
bool IsTraced()
{
    __asm
    {
        push 3
        pop  gs

    __asm SeclectorsLbl:
        mov  ax, gs
        cmp  al, 3
        je   SeclectorsLbl

        push 3
        pop  gs
        mov  ax, gs
        cmp  al, 3
        jne  Selectors_Debugged
    }

    return false;

Selectors_Debugged:
    return true;
}
```
### 8.4. DbgPrint()
1 số hàm `ntdll!DbgPrint()` và `kernel32!OutputDebugStringW()` gây ra ngoại lệ `DBG_PRINTEXCEPTION_C (0x40010006)`.  Nếu 1 chương trình chạy với 1 debugger, debugger sẽ xử lí ngoại lệ đó. Nhưng nếu không có trình gỡ lỗi nào, và một trình xử lý ngoại lệ được đăng ký, thì ngoại lệ này sẽ được bắt bởi `exception handler`
Code C:
```cpp=
bool IsDebugged()
{
    __try
    {
        RaiseException(DBG_PRINTEXCEPTION_C, 0, 0, 0);
    }
    __except(GetExceptionCode() == DBG_PRINTEXCEPTION_C)
    {
        return false;
    }

    return true;
}
```
### 8.5. DbgSetDebugFilterState()
- `ntdll!DbgSetDebugFilterState()` và `ntdll!NtSetDebugFilterState()`  dùng để kiểm tra cờ do `kernel debugger` hiện diện.
- Nếu một `kernel debugger` đang gắn vào hệ thống, các hàm này sẽ trả về success.
Code C:
```cpp=
bool IsDebugged()
{
    return NT_SUCCESS(ntdll::NtSetDebugFilterState(0, 0, TRUE));
}
```
### 8.6. NtYieldExecution() / SwitchToThread()
Kỹ thuật này không hoàn toàn đáng tin cậy nhưng vẫn có thể dùng làm anti-tracing.
Khi 1 ứng dụng bị theo dõi bởi 1 debugger và `single step` được thực hiện, ngữ cảnh không thể được chuyển sang luồng khác.
- Nghĩa là `ntdll!NtYieldExecution()` trả về `STATUS_NO_YIELD_PERFORMED ( 0x40000024 )` -> `kernel32!SwitchToThread()` trả về giá trị 0.
- Ý tưởng là có một vòng lặp, trong đó một biến đếm sẽ được dịch bit sang trái nếu `SwitchToThread()` trả về 
 (hoặc `NtYieldExecution()` trả về `STATUS_NO_YIELD_PERFORMED`).
- Nếu sau vòng lặp, biến đếm bằng (tức đã dịch bit đủ 
 lần) ––> debbuger detect.
Code C:
```cpp=
bool IsDebugged()
{
    BYTE ucCounter = 1;
    for (int i = 0; i < 8; i++)
    {
        Sleep(0x0F);
        ucCounter <<= (1 - SwitchToThread());
    }

    return ucCounter == 0;
}
```
### 8.7. VirtualAlloc() / GetWriteWatch()
Kỹ thuật này khai thác tính năng Write Watch (theo dõi ghi) của trình quản lý bộ nhớ ảo (Virtual Memory Manager) trong Windows.
- VirtualAlloc() với cờ MEM_WRITE_WATCH: Khi cấp phát bộ nhớ, lập trình viên có thể sử dụng cờ MEM_WRITE_WATCH. Cờ này yêu cầu hệ điều hành theo dõi và ghi lại các trang bộ nhớ (memory pages) nào trong vùng được cấp phát đã bị thực hiện thao tác ghi (write).
- GetWriteWatch(): Hàm này được dùng để truy xuất danh sách các địa chỉ của các trang bộ nhớ đã bị ghi vào kể từ khi vùng nhớ được cấp phát (hoặc từ lần reset trạng thái gần nhất).
- Phương pháp này hoạt động dựa trên giả định rằng các công cụ Debugger thường xuyên phải can thiệp vào bộ nhớ của tiến trình để hoạt động (ví dụ: đặt Breakpoint, thay đổi giá trị biến, tiêm mã).
 
Quy trình thực hiện như sau:
- Thiết lập bẫy: Mã độc (hoặc chương trình bảo vệ) sử dụng VirtualAlloc để cấp phát một vùng bộ nhớ đệm (buffer) với quyền MEM_WRITE_WATCH.
- Thực thi (hoặc chờ đợi): Chương trình thực hiện các tác vụ bình thường hoặc để trống vùng nhớ đó, đảm bảo rằng chính chương trình không thực hiện thao tác ghi nào không mong muốn vào vùng nhớ này.
- Sự can thiệp của Debugger (Nếu có): Nếu một debugger đang gỡ lỗi tiến trình, nó có thể vô tình hoặc chủ ý ghi dữ liệu vào vùng nhớ này. Ví dụ: đặt breakpoint, patch mã 
- Kiểm tra: Chương trình gọi hàm GetWriteWatch().
- Kết quả bình thường: Hàm trả về danh sách rỗng hoặc chỉ chứa các địa chỉ mà chương trình đã chủ động ghi.
- Kết quả bị Debug: Nếu hàm trả về các địa chỉ bộ nhớ đã bị ghi mà chương trình không hề tác động đến, điều này chứng tỏ có một tác nhân bên ngoài (Debugger) đã can thiệp vào vùng nhớ này.

Code C:
```cpp=
bool Generic::CheckWrittenPages1() const {
    const int SIZE_TO_CHECK = 4096;

    PVOID* addresses = static_cast<PVOID*>(VirtualAlloc(NULL, SIZE_TO_CHECK * sizeof(PVOID), MEM_RESERVE | MEM_COMMIT, PAGE_READWRITE));
    if (addresses == NULL)
    {
        return true;
    }

    int* buffer = static_cast<int*>(VirtualAlloc(NULL, SIZE_TO_CHECK * SIZE_TO_CHECK, MEM_RESERVE | MEM_COMMIT | MEM_WRITE_WATCH, PAGE_READWRITE));
    if (buffer == NULL)
    {
        VirtualFree(addresses, 0, MEM_RELEASE);
        return true;
    }

    // Read the buffer once
    buffer[0] = 1234;

    ULONG_PTR hits = SIZE_TO_CHECK;
    DWORD granularity;
    if (GetWriteWatch(0, buffer, SIZE_TO_CHECK, addresses, &hits, &granularity) != 0)
    {
        return true;
    }
    else
    {
        VirtualFree(addresses, 0, MEM_RELEASE);
        VirtualFree(buffer, 0, MEM_RELEASE);

        return (hits == 1) ? false : true;
    }
}
```
```cpp=
bool Generic::CheckWrittenPages2() const {
    BOOL result = FALSE, error = FALSE;

    const int SIZE_TO_CHECK = 4096;

    PVOID* addresses = static_cast<PVOID*>(VirtualAlloc(NULL, SIZE_TO_CHECK * sizeof(PVOID), MEM_RESERVE | MEM_COMMIT, PAGE_READWRITE));
    if (addresses == NULL)
    {
        return true;
    }

    int* buffer = static_cast<int*>(VirtualAlloc(NULL, SIZE_TO_CHECK * SIZE_TO_CHECK, MEM_RESERVE | MEM_COMMIT | MEM_WRITE_WATCH, PAGE_READWRITE));
    if (buffer == NULL)
    {
        VirtualFree(addresses, 0, MEM_RELEASE);
        return true;
    }

    // Make some calls where a buffer *can* be written to, but isn't actually edited because we pass invalid parameters    
    if (GlobalGetAtomName(INVALID_ATOM, (LPTSTR)buffer, 1) != FALSE
        || GetEnvironmentVariable("This variable does not exist", (LPSTR)buffer, 4096 * 4096) != FALSE
        || GetBinaryType("This name does not exist", (LPDWORD)buffer) != FALSE
        || HeapQueryInformation(0, (HEAP_INFORMATION_CLASS)69, buffer, 4096, NULL) != FALSE
        || ReadProcessMemory(INVALID_HANDLE_VALUE, (LPCVOID)0x69696969, buffer, 4096, NULL) != FALSE
        || GetThreadContext(INVALID_HANDLE_VALUE, (LPCONTEXT)buffer) != FALSE
        || GetWriteWatch(0, &result, 0, NULL, NULL, (PULONG)buffer) == 0)
    {
        result = false;
        error = true;
    }

    if (error == FALSE)
    {
        // A this point all calls failed as they're supposed to
        ULONG_PTR hits = SIZE_TO_CHECK;
        DWORD granularity;
        if (GetWriteWatch(0, buffer, SIZE_TO_CHECK, addresses, &hits, &granularity) != 0)
        {
            result = FALSE;
        }
        else
        {
            // Should have zero reads here because GlobalGetAtomName doesn't probe the buffer until other checks have succeeded
            // If there's an API hook or debugger in here it'll probably try to probe the buffer, which will be caught here
            result = hits != 0;
        }
    }

    VirtualFree(addresses, 0, MEM_RELEASE);
    VirtualFree(buffer, 0, MEM_RELEASE);

    return result;
}
```