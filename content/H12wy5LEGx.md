# Windows API
Windows API, thường được gọi là Win32 API, là tập hợp các hàm, cấu trúc dữ liệu, hằng số và giao diện do Microsoft cung cấp để chương trình tương tác với hệ điều hành Windows.
Thông qua Windows API, chương trình có thể:
```
Tạo và quản lý tiến trình, luồng.
Đọc và ghi tệp.
Cấp phát và bảo vệ bộ nhớ.
Tạo cửa sổ, hộp thoại, menu.
Truy cập Registry.
Giao tiếp mạng.
Kiểm tra thông tin máy tính và người dùng.
Giao tiếp với dịch vụ, driver hoặc thiết bị.
Thực hiện các chức năng bảo mật và xác thực.
```
Windows API không chỉ được dùng bởi malware. Nó được sử dụng trong hầu hết phần mềm Windows:
```
Phần mềm thông thường.
Công cụ quản trị hệ thống.
Antivirus và EDR.
Công cụ red team.
Debugger.
Malware.
Driver và các sản phẩm bảo mật.
```
Điểm khác biệt nằm ở mục đích và chuỗi hành vi, không phải chỉ ở việc một API cụ thể xuất hiện.
## Cấu trúc của API
Cấu trúc của Win32 API được phân chia theo mô hình từ trên xuống dưới, bao gồm các thành phần kỹ thuật sau:
- API: Khái niệm chung chỉ bất kỳ lời gọi hàm nào trong cấu trúc Win32.
- Header files/Imports: Định nghĩa các thư viện cần nạp tại thời điểm thực thi (run-time) và sử dụng con trỏ (pointer) để xác định địa chỉ hàm.
- Core DLLs: Nhóm các thư viện liên kết động cốt lõi (KERNEL32.DLL, USER32.DLL, ADVAPI32.DLL) cung cấp các dịch vụ hệ thống và người dùng độc lập với hệ thống con.
- Supplemental DLLs: Bao gồm khoảng 36 DLL bổ sung (NTDLL, COM, FVEAPI...) quản lý các hệ thống con cụ thể của hệ điều hành.
- Call Structures: Cấu trúc định nghĩa định dạng của lời gọi API và các tham số đi kèm.
- API Calls: Các lệnh gọi hàm thực tế được mã nguồn ứng dụng khởi tạo thông qua địa chỉ con trỏ.
- In/Out Parameters: Các giá trị đầu vào ([in]) và đầu ra ([out]) được quy định nghiêm ngặt bởi cấu trúc hàm.
# Các loại Dll chính
Kernel32.dll : Cung cấp các API liên quan đến
```
Tiến trình.
Luồng.
Bộ nhớ.
Tệp.
Đồng bộ hóa.
Dynamic library.
Môi trường hệ thống.
```
User32.dll : Liên quan đến giao diện người dùng:
```
Cửa sổ.
Keyboard.
Mouse.
Message loop.
Hook giao diện.
Dialog.
```
Advapi32.dll : Liên quan đến:
```
Registry.
Service.
Token.
Quyền truy cập.
Security descriptor.
Event logging.
```
## Supplemental DLLs
| DLL           | Chức năng                                             |
| ------------- | ----------------------------------------------------- |
| `ntdll.dll`   | Native API, system-call stubs, loader, runtime nội bộ |
| `ws2_32.dll`  | Winsock và networking                                 |
| `wininet.dll` | Giao tiếp Internet mức cao                            |
| `winhttp.dll` | HTTP client                                           |
| `crypt32.dll` | Certificate và cryptography                           |
| `bcrypt.dll`  | Cryptography thế hệ mới                               |
| `ole32.dll`   | COM                                                   |
| `shell32.dll` | Windows Shell                                         |
| `psapi.dll`   | Thông tin tiến trình và module                        |
| `dbghelp.dll` | Debugging và symbol                                   |
| `fveapi.dll`  | Một số chức năng liên quan BitLocker                  |
# Call structure
Call structure là định nghĩa chính xác của hàm:
- Kiểu trả về.
- Tên hàm.
- Danh sách tham số.
- Tham số đầu vào.
- Tham số đầu ra.

Ví dụ:
```cpp=
BOOL WriteProcessMemory(
    HANDLE  hProcess,
    LPVOID  lpBaseAddress,
    LPCVOID lpBuffer,
    SIZE_T  nSize,
    SIZE_T  *lpNumberOfBytesWritten
);
```
# Input và output parameters
Microsoft thường đánh dấu tham số bằng:
```
[in]
[out]
[in, out]
[optional]
```
Ví dụ:
```cpp=
BOOL WriteProcessMemory(
  [in]  HANDLE  hProcess,
  [in]  LPVOID  lpBaseAddress,
  [in]  LPCVOID lpBuffer,
  [in]  SIZE_T  nSize,
  [out] SIZE_T  *lpNumberOfBytesWritten
);
```
Ý nghĩa
| Tham số                  | Giải thích                             |
| ------------------------ | -------------------------------------- |
| `hProcess`               | Handle tới tiến trình đích             |
| `lpBaseAddress`          | Địa chỉ cần ghi trong tiến trình đích  |
| `lpBuffer`               | Bộ đệm nguồn của chương trình hiện tại |
| `nSize`                  | Số byte cần ghi                        |
| `lpNumberOfBytesWritten` | Nhận số byte thực tế đã ghi            |
# Import Address Table
Đối với C/C++, compiler và linker tạo thông tin import trong PE file.
Khi chương trình được nạp:
- Windows loader đọc danh sách DLL cần thiết.
- Loader ánh xạ DLL vào tiến trình.
- Loader tìm các exported function.
- Loader ghi địa chỉ của chúng vào Import Address Table – IAT.
- Chương trình gọi hàm thông qua địa chỉ trong IAT.
# Dynamic API resolution
Chương trình cũng có thể tự tìm API trong runtime:
```cpp=
HMODULE module = GetModuleHandleW(L"kernel32.dll");

FARPROC address = GetProcAddress(
    module,
    "VirtualAlloc"
);
```
## Quy tắc đặt tên API
![image](https://hackmd.io/_uploads/rJvf79U4Gg.png)
# Các kiểu dữ liệu Thường gặp
| Kiểu        | Ý nghĩa                             |
| ----------- | ----------------------------------- |
| `BOOL`      | Giá trị đúng/sai kiểu Windows       |
| `DWORD`     | Số nguyên không dấu 32-bit          |
| `WORD`      | Số nguyên 16-bit                    |
| `BYTE`      | Một byte                            |
| `HANDLE`    | Handle tới object Windows           |
| `HMODULE`   | Handle tới module                   |
| `HWND`      | Handle tới cửa sổ                   |
| `LPVOID`    | Con trỏ `void*`                     |
| `LPCVOID`   | Con trỏ chỉ đọc `const void*`       |
| `LPSTR`     | Con trỏ chuỗi ANSI có thể sửa       |
| `LPCSTR`    | Con trỏ chuỗi ANSI chỉ đọc          |
| `LPWSTR`    | Con trỏ chuỗi Unicode có thể sửa    |
| `LPCWSTR`   | Con trỏ chuỗi Unicode chỉ đọc       |
| `SIZE_T`    | Kiểu kích thước phụ thuộc kiến trúc |
| `DWORD_PTR` | Số nguyên đủ lớn để chứa con trỏ    |
| `FARPROC`   | Con trỏ tổng quát tới function      |

Tiền tố thường có ý nghĩa sau :
```
P   = pointer
LP  = long pointer, tên gọi lịch sử
C   = const
W   = wide character
STR = string
```
- `object ` : Đối tượng Windows, là một cấu trúc dữ liệu được khởi tạo và quản lý bởi trình quản lý đối tượng (Object Manager) bên trong nhân hệ điều hành (Kernel). Cấu trúc này dùng để đại diện và lưu trữ trạng thái của một tài nguyên hệ thống.
- Các loại Object phổ biến: Tệp tin (File), tiến trình (Process), luồng (Thread), công cụ đồng bộ hóa (Mutex, Semaphore, Event), hoặc các kết nối mạng (Socket).
- Cơ chế hoạt động với HANDLE: Các phần mềm hoạt động ở chế độ người dùng (User-mode) không có đặc quyền truy xuất trực tiếp vào cấu trúc dữ liệu của Object trên RAM. Thay vào đó, hệ điều hành trả về một HANDLE (một giá trị chỉ mục định danh). Ứng dụng sẽ sử dụng giá trị HANDLE này làm tham số trong các lệnh gọi Windows API để yêu cầu Kernel thực hiện thay đổi lên Object tương ứng.
- `module ` : Module là một tệp nhị phân chứa mã lệnh máy (executable code) và dữ liệu, đã được trình nạp của hệ điều hành (Windows Loader) phân bổ và ánh xạ (map) vào không gian địa chỉ ảo của một tiến trình đang thực thi, Giá trị HMODULE mà bạn thấy trong bảng thực chất là một con trỏ (pointer) trỏ tới địa chỉ bộ nhớ cơ sở (Base Address) – tức là vị trí bắt đầu của Module đó bên trong không gian bộ nhớ của tiến trình.
# Handle
Trong máy tính, Handle là một tham chiếu (định danh) trừu tượng được hệ điều hành cấp để chương trình có thể truy xuất, quản lý các tài nguyên như file, tiến trình, luồng, hoặc cửa sổ ứng dụng. Nó hoạt động giống như một chiếc chìa khóa giúp phần mềm tương tác với các đối tượng trong bộ nhớ.
Ví dụ object có thể là:
```
Process.
Thread.
File.
Event.
Mutex.
Token.
Registry key.
Window.
```
Ví dụ mở 1 process
```cpp=
HANDLE hProcess = OpenProcess(
    PROCESS_QUERY_INFORMATION,
    FALSE,
    pid
);
```
Chương trình không nhận trực tiếp cấu trúc kernel của process. Nó nhận một handle để tham chiếu tới object đó.
Khi không dùng nữa, handle thường phải được đóng:
```
CloseHandle(hProcess);
```
Không đóng handle có thể gây handle leak.
# Windows API trong PowerShell
PowerShell chạy trên `.NET` nên có thể sử dụng P/Invoke thông qua `Add-Type`.
Ví dụ khai báo : 
```cpp=
$MethodDefinition = @"
using System;
using System.Runtime.InteropServices;

public static class NativeMethods
{
    [DllImport("kernel32.dll",
        CharSet = CharSet.Unicode,
        SetLastError = true)]
    public static extern IntPtr GetModuleHandle(
        string lpModuleName
    );

    [DllImport("kernel32.dll",
        CharSet = CharSet.Ansi,
        SetLastError = true)]
    public static extern IntPtr GetProcAddress(
        IntPtr hModule,
        string procName
    );
}
"@
```
Compile thành type `.NET`:
```
Add-Type -TypeDefinition $MethodDefinition
```
Gọi API:
```
$module = [NativeMethods]::GetModuleHandle(
    "kernel32.dll"
)
```
Add-Type có thể:
```
Compile C# source.
Tạo một type trong phiên PowerShell.
Cho phép PowerShell gọi unmanaged API.
````
Việc Add-Type xuất hiện trong PowerShell không mặc định là độc hại, nhưng thường được giám sát vì nó có thể mở rộng khả năng của script.
# Các API thường bị lạm dụng
## LoadLibraryA/W
- Nạp DLL vào không gian địa chỉ của tiến trình hiện tại.

Dùng hợp pháp:
```
Plugin.
Dynamic dependency.
Optional feature.
```
Có thể bị lạm dụng:
```
Nạp payload DLL.
DLL injection.
Nạp DLL từ đường dẫn đáng ngờ.
```
## GetUserNameA/W
Lấy tên user hiện tại.
Malware có thể dùng để:
```
Thu thập thông tin môi trường.
Xác định mục tiêu.
Tạo victim ID.
Tránh một số sandbox.
```
## GetComputerNameA/W
## GetVersionExA/W
## GetModuleFileNameA/W
Lấy đường dẫn đầy đủ của executable hoặc module.
Có thể dùng để:
```
Tìm vị trí chương trình hiện tại.
Tạo persistence tương đối với đường dẫn executable.
Sao chép chính nó.
Kiểm tra vị trí đang chạy.
```
## GetStartupInfoA/W
Truy xuất `STARTUPINFO` của tiến trình.
Thông tin có thể bao gồm:
```
Desktop.
Window station.
Standard handles.
Trạng thái hiển thị cửa sổ.
```
## GetModuleHandle
Lấy handle của module đã được nạp.
Ví dụ:
```cpp=
HMODULE module = GetModuleHandleW(
    L"kernel32.dll"
);
```
Khác với LoadLibrary:
```
GetModuleHandle không nạp DLL mới.
Nó tìm module đã có trong tiến trình.
```
## GetProcAddress
Chức năng chính của nó là tìm kiếm và trả về địa chỉ bộ nhớ của một hàm hoặc biến được xuất (exported) từ một thư viện liên kết động (Dynamic-Link Library - DLL).
Ví dụ:
```cpp=
FARPROC proc = GetProcAddress(
    module,
    "VirtualAlloc"
);
```

Malware có thể dùng để:
```
Ẩn import tĩnh.
Resolve API động.
Giảm dấu hiệu trong Import Table.
Chọn API ở runtime.
```
## VirtualProtect
Thay đổi quyền bảo vệ của vùng bộ nhớ.
Ví dụ quyền:
```
PAGE_READONLY
PAGE_READWRITE
PAGE_EXECUTE_READ
PAGE_EXECUTE_READWRITE
```
Dùng hợp pháp:
```
JIT compiler.
Runtime.
Debugger.
Hot patching.
Game engine.
```
Có thể bị lạm dụng để biến vùng dữ liệu thành vùng executable.

Một chuỗi đáng chú ý:
```
WRITE
  ->
VirtualProtect
  ->
EXECUTE
```
# Phân tích C# : keylogger
Luồng hoạt động:
- Bước 1: Lấy thông tin tiến trình/module hiện tại.
- Bước 2: Đăng ký low-level keyboard hook bằng
SetWindowsHookEx.
- Bước 3: Duy trì message loop để nhận sự kiện.
- Bước 4: Gỡ hook bằng UnhookWindowsHookEx khi thoát.
```cpp=
public static void Main()
{
    _hookID = SetHook(_proc);
    Application.Run();
    UnhookWindowsHookEx(_hookID);
    Application.Exit();
}
```
Trình tự :
```
1. SetHook(_proc)
2. Đăng ký callback xử lý sự kiện bàn phím
3. Application.Run() duy trì message loop
4. Windows gọi callback khi có keyboard event
5. Khi thoát, UnhookWindowsHookEx tháo hook
```
## SetHook
```Cpp=
private static IntPtr SetHook(
    LowLevelKeyboardProc proc
)
{
    using (
        Process curProcess =
            Process.GetCurrentProcess()
    )
    {
        return SetWindowsHookEx(
            WHKEYBOARDLL,
            proc,
            GetModuleHandle(
                curProcess.ProcessName
            ),
            0
        );
    }
}
```
- `Process.GetCurrentProcess()` : Đây là hàm `.NET` lấy object đại diện cho tiến trình hiện tại.
- `GetModuleHandle(...)`: Lấy handle tới module đã nạp.Module handle được truyền cho `SetWindowsHookEx`.
- `SetWindowsHookEx` : Cài hook vào hook chain.
Các tham số:
```cpp=
HHOOK SetWindowsHookExW(
    int       idHook,
    HOOKPROC  lpfn,
    HINSTANCE hmod,
    DWORD     dwThreadId
);
```
Trong đó: 
| Tham số      | Giá trị                  |
| ------------ | ------------------------ |
| `idHook`     | `WH_KEYBOARD_LL`, tức 13 |
| `lpfn`       | Callback `_proc`         |
| `hmod`       | Module chứa callback     |
| `dwThreadId` | `0`                      |



dwThreadId = 0 nghĩa là hook không giới hạn ở một thread cụ thể theo cách dùng trong trường hợp global low-level hook.
- `UnhookWindowsHookEx` :Gỡ hook khi chương trình kết thúc.
Điều này giúp:
```
Giải phóng tài nguyên.
Tránh callback còn tồn tại.
Kết thúc chương trình sạch hơn.
```
## Shellcode Launcher
Chương trình thực thi mã độc nạp các đoạn mã vào bộ nhớ nội tại và tiến hành kích hoạt luồng để chạy mã độc lập:
- `VirtualAlloc`: Cấp phát một vùng bộ nhớ trống với đặc quyền thực thi - đọc - ghi (PAGE_EXECUTE_READWRITE).
- Hàm ngoại vi (như Marshal.Copy): Ghi dữ liệu dạng byte của shellcode vào không gian bộ nhớ vừa cấp phát.
- `CreateThread`: Khởi tạo một luồng xử lý mới tại địa chỉ con trỏ của vùng nhớ đã chứa shellcode.
- `WaitForSingleObject`: Giữ tiến trình cha duy trì thời gian thực thi cho đến khi tín hiệu báo hiệu luồng đã hoàn tất.
### Chuỗi hoạt động
```cpp=
UInt32 funcAddr = VirtualAlloc(
    0,
    (UInt32)shellcode.Length,
    MEM_COMMIT,
    PAGE_EXECUTE_READWRITE
);
```
Bước này cấp phát vùng nhớ:
```
Kích thước bằng độ dài shellcode.
Trạng thái committed.
Quyền đọc, ghi và thực thi.
```
Kết quả sẽ trả về địa chỉ vùng nhớ mới.
```
Marshal.Copy(
    shellcode,
    0,
    (IntPtr)funcAddr,
    shellcode.Length
);
```
Bước này sao chép byte từ managed array: `shellcode[]` sang vùng bộ nhớ unmanaged tại `funcAddr`.
```cpp=
hThread = CreateThread(
    0,
    0,
    funcAddr,
    pinfo,
    0,
    ref threadId
);
```
- `CreateThread` tạo thread mới, Địa chỉ bắt đầu thread được đặt thành: `funcAddr`.
Vì `funcAddr` chứa `shellcode`, thread bắt đầu thực thi các byte ở đó.
```
WaitForSingleObject(
    hThread,
    0xFFFFFFFF # infinite
);
```
Thread chính chờ cho tới khi thread shellcode kết thúc.
Trình tự:
```
shellcode byte array
        |
        v
VirtualAlloc
cấp phát vùng nhớ RWX
        |
        v
Marshal.Copy
chép shellcode vào vùng nhớ
        |
        v
CreateThread
đặt entry point = địa chỉ shellcode
        |
        v
CPU thực thi shellcode
        |
        v
WaitForSingleObject
chờ thread kết thúc
```
