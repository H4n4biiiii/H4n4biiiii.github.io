# Process
Proxess là 1 tiến trình duy trì và đại diện cho quá trình thực thi của một chương trình.
Mỗi tiến trình cung cấp các tài nguyên cần thiết để thực thi mã lệnh.
Process có các thành phần sau : 
| Thành phần                    | Ý nghĩa                          |
| ----------------------------- | -------------------------------- |
| Private virtual address space | Không gian địa chỉ ảo riêng      |
| Executable code               | Mã lệnh của chương trình         |
| Open handles                  | Tham chiếu tới các kernel object Định nghĩa các handle trỏ tới các tài nguyên hệ thống mà tiến trình có quyền truy cập. |
| Security context              | Danh tính và quyền của process , Một access token định nghĩa người dùng, các nhóm bảo mật, đặc quyền và các thông tin bảo mật liên quan khác.  |
| Process ID                    | Mã số định danh                  |
| Environment variables         | Biến môi trường                  |
| Priority class                | Mức ưu tiên thực thi             |
| Working set                   | Các page hiện nằm trong RAM      |
| Threads                       | Các đơn vị thực thi              |

Cấu trúc tiến trình khi được nạp vào bộ nhớ:
- Code: Mã lệnh để tiến trình thực thi.
- Global Variables: Các biến trạng thái được lưu trữ.
- Process Heap: Vùng nhớ heap được định nghĩa để lưu trữ dữ liệu động.
- Process Resources: Định nghĩa các tài nguyên bổ sung khác của tiến trình.
- Environment Block: Cấu trúc dữ liệu dùng để định nghĩa các thông tin của tiến trìn
## Process Environment Block
Ở user mode, cấu trúc đặc biệt quan trọng là PEB — `Process Environment Block`.
Cấu trúc PEB:
```
PEB
├── BeingDebugged
├── ImageBaseAddress
├── Ldr
│   ├── InLoadOrderModuleList
│   ├── InMemoryOrderModuleList
│   └── InInitializationOrderModuleList
├── ProcessParameters
│   ├── ImagePathName
│   ├── CommandLine
│   └── Environment
└── ProcessHeap
```
Các thành phần kỹ thuật quan trọng trong PEB:
- `BeingDebugged`: Nằm tại offset 0x02. Là một biến cờ (1 byte) có giá trị là 1 nếu tiến trình đang bị gắn bởi một trình gỡ lỗi (debugger) tại User Mode. Thường được phần mềm kiểm tra (`IsDebuggerPresent()`) để thực thi các kỹ thuật anti-debugging.
- `ImageBaseAddress`: Chứa địa chỉ cơ sở (base address) trên bộ nhớ ảo nơi mã nhị phân thực thi (.exe) được nạp.
- `Ldr (PEB_LDR_DATA)`: Một trong những trường quan trọng nhất. Nó là một con trỏ trỏ đến cấu trúc `PEB_LDR_DATA`. Cấu trúc này chứa các danh sách liên kết vòng kép (doubly-linked lists) duy trì thông tin về tất cả các module (file `.exe` và `.dll`) đang được nạp vào không gian bộ nhớ của tiến trình. Các danh sách này bao gồm:
    - `InLoadOrderModuleList`: Sắp xếp theo thứ tự nạp vào bộ nhớ.
    - `InMemoryOrderModuleList`: Sắp xếp theo thứ tự địa chỉ bộ nhớ.
    - `InInitializationOrderModuleList`: Sắp xếp theo thứ tự thực thi hàm khởi tạo (DllMain).
    - `ProcessParameters (RTL_USER_PROCESS_PARAMETERS)`: Con trỏ chứa thông tin khởi tạo tiến trình, bao gồm đường dẫn tệp thực thi (ImagePathName), dòng lệnh (CommandLine), và các biến môi trường (Environment Variables).
 
Vị trí và Truy cập: Được truy xuất gián tiếp thông qua con trỏ PEB nằm bên trong TEB của luồng hiện tại.
- Lấy PEB trên x86: mov eax, fs:[0x30]
- Lấy PEB trên x64: mov rax, gs:[0x60]
 
Trong reverse engineering, shellcode đôi khi duyệt:
```
TEB → PEB → PEB_LDR_DATA → Module list
```
để tìm kernel32.dll hoặc ntdll.dll mà không gọi API import trực tiếp.
## TEB - PEB
Tương tác Kỹ thuật giữa TEB và PEB trong Bộ nhớ
Kiến trúc luồng truy xuất (TEB -> PEB -> Ldr) thường xuyên được sử dụng trong lập trình cấp thấp, phát triển mã khai thác (shellcode) hoặc kỹ thuật phân tích mã độc:
- Đọc thanh ghi đoạn (FS hoặc GS) để xác định vị trí của TEB.
- Đọc giá trị tại offset tương ứng trong TEB (0x30 hoặc 0x60) để lấy địa chỉ cấu trúc PEB.
- Truy cập trường Ldr bên trong PEB để đọc các danh sách liên kết chứa thông tin module.
- Duyệt danh sách (như `InMemoryOrderModuleList`) để lấy địa chỉ (Base Address) của các DLL cốt lõi (như `ntdll.dll` hoặc `kernel32.dll`).
- Phân tích cấu trúc `PE` của các DLL này để tìm bảng `Export Address Table`, từ đó tự động phân giải (resolve) địa chỉ của các hàm API cần thiết (như `LoadLibraryA`, `GetProcAddress`) mà không phải phụ thuộc vào `Windows API Loader`.
# Thread
- Thread là 1 đơn vị thực thi nhỏ nhất do process triển khai.
- Chức năng cốt lõi của luồng là kiểm soát quá trình thực thi của tiến trình.
- Các luồng dùng chung tài nguyên với tiến trình cha của chúng, bao gồm mã lệnh và các biến toàn cục.
 
Ví dụ:
```
Process: browser.exe

Thread 1 → xử lý UI
Thread 2 → xử lý network
Thread 3 → render
Thread 4 → decode video
```
Một thread gồm có các thành phần sau : 
```
Instruction pointer
CPU registers
Stack
Thread ID
Priority
Scheduling state
TEB
TLS
Exception state
```
Các vùng dữ liệu độc lập của một luồng bao gồm:
- Stack: Chứa tất cả dữ liệu cụ thể của luồng như các ngoại lệ và các lệnh gọi thủ tục (procedure calls).
- Thread Local Storage (TLS): Các con trỏ dùng để cấp phát không gian lưu trữ cho một môi trường dữ liệu duy nhất.
- Stack Argument: Một giá trị duy nhất được hệ thống gán cho mỗi luồng.
- Context Structure: Cấu trúc lưu giữ các giá trị thanh ghi máy (machine register) được kernel duy trì.
##  TEB (Thread Environment Block)
TEB là cấu trúc dữ liệu được khởi tạo cho mỗi luồng (thread) đang chạy trong hệ thống. Hệ điều hành duy trì một TEB riêng biệt để lưu trữ ngữ cảnh hoạt động cục bộ của luồng đó.
TEB chứa:
```
Thread ID
Process ID
Stack base
Stack limit
LastErrorValue
TLS slots
Pointer tới PEB
Một số dữ liệu runtime
```
Quan hệ:
```
Thread
  ↓
TEB
  ↓
PEB
  ↓
Thông tin process
```
Trên Windows x64, thường có thể truy cập TEB qua GS.
# Virtual Memory
- Virtual memory cung cấp cho mỗi process 1 không gian địa chỉ ảo riêng, ngăn chặn việc ghi trực tiếp vào bộ nhớ vật lý để giảm rủi ro xung đột giữa các ứng dụng.
![image](https://hackmd.io/_uploads/rJgQVt8NMl.png)
Một memory manager đảm nhiệm việc dịch các địa chỉ ảo này sang địa chỉ vật lý.
```
Program
   ↓ Virtual Address
Memory Manager + Page Tables
   ↓ Physical Address
RAM
```
## page
Virtual memory được chia thành các page.
Kích thước page thông thường:
```
4 KB = 4096 bytes = 0x1000
```
Ví dụ một vùng 12 KB gồm ba page:
```
Page 1: 0x0000 - 0x0FFF
Page 2: 0x1000 - 0x1FFF
Page 3: 0x2000 - 0x2FFF
```
Mỗi page có thể có trạng thái và protection riêng.
| Protection             | Ý nghĩa                  |
| ---------------------- | ------------------------ |
| PAGE_NOACCESS          | Không đọc, ghi, thực thi |
| PAGE_READONLY          | Chỉ đọc                  |
| PAGE_READWRITE         | Đọc và ghi               |
| PAGE_EXECUTE           | Thực thi                 |
| PAGE_EXECUTE_READ      | Đọc và thực thi          |
| PAGE_EXECUTE_READWRITE | Đọc, ghi và thực thi     |
# DLL
- DLL là thư viện chứa mã và dữ liệu có khả năng được sử dụng đồng thời bởi nhiều chương trình.
- Kiến trúc DLL thúc đẩy tính module hóa, tái sử dụng mã lệnh, tối ưu bộ nhớ và giảm dung lượng đĩa, giúp hệ điều hành chạy nhanh hơn.

1 số chức năng: 
```
user32.dll     → cửa sổ, input, MessageBox
advapi32.dll   → registry, services, security
ws2_32.dll     → Winsock networking
ntdll.dll      → Native API, loader, runtime thấp
```
## DllMain
DllMain là entry point đặc biệt của DLL.
Windows loader có thể gọi nó khi:
```
DLL_PROCESS_ATTACH
DLL_THREAD_ATTACH
DLL_THREAD_DETACH
DLL_PROCESS_DETACH
```
##  Load-time dynamic linking
-  Ứng dụng thực hiện các lệnh gọi tường minh đến các hàm DLL; cơ chế này yêu cầu tệp header (.h) và tệp thư viện import (.lib).
```
Windows loader
    ↓
Đọc Import Table
    ↓
Tìm sampleDLL.dll
    ↓
Map DLL vào process
    ↓
Tìm địa chỉ HelloWorld
    ↓
Ghi địa chỉ vào IAT
```
## Run-time Dynamic Linking
Run-time dynamic linking: Ứng dụng sử dụng hàm `LoadLibrary` hoặc `LoadLibraryEx` để tải DLL vào bộ nhớ trong thời gian chạy. Sau đó, hàm `GetProcAddress` được gọi để định vị các hàm DLL được export. Mã độc thường ưu tiên kỹ thuật run-time linking để dễ dàng thao tác dịch chuyển tệp trong các vùng bộ nhớ.
Windows:
```
Tìm DLL
Map DLL vào virtual memory
Resolve dependencies của DLL
Chạy loader initialization
Trả về module handle/base
```
- `HMODULE` về thực tế thường tương ứng với base address của module trong process.
# Interacting with windows internals.
## User Mode và Kernel Mode
User Mode: Application thông thường chạy ở user mode.
Hạn chế:
```
Không truy cập tùy ý physical memory
Không thực thi privileged instructions
Không trực tiếp điều khiển hardware
Không đọc kernel memory tùy ý
Không chỉnh page table trực tiếp
```
Kernel Mode : Kernel và phần lớn driver chạy ở kernel mode.
Có quyền : 
```
Truy cập memory toàn hệ thống
Quản lý process/thread
Quản lý page table
Xử lý interrupt
Giao tiếp thiết bị
Thực thi privileged instruction
```
| User mode                            | Kernel mode                                      |
| ------------------------------------ | ------------------------------------------------ |
| Quyền hạn chế                        | Quyền rất cao                                    |
| Address space riêng                  | Kernel space được chia sẻ theo thiết kế hệ thống |
| Không trực tiếp điều khiển phần cứng | Có thể điều khiển phần cứng qua driver           |
| Crash thường ảnh hưởng một process   | Crash có thể ảnh hưởng toàn hệ thống             |
## Switching point
Switching point là vị trí execution chuyển từ user mode sang kernel mode
![image](https://hackmd.io/_uploads/rkfWFKU4zx.png)
Trên Windows x64, syscall stub có thể gần giống:
```
mov r10, rcx
mov eax, syscall_number
syscall
ret
```
Ý nghĩa:
```
r10 ← chuẩn bị theo syscall convention
eax ← số hiệu system service
syscall → chuyển sang kernel mode
ret → quay về user mode sau khi hoàn tất
```
Syscall number có thể thay đổi giữa các bản Windows, nên hardcode syscall number không phải cách ổn định.
## C# và CLR
Code C# không thường gọi trực tiếp instruction syscall, ứng dụng sẽ thực thi qua CLR trước khi tương tác với Win32 API và tạo system calls.
Mà gọi như sau : 
```
C# application
    ↓
.NET runtime / CLR
    ↓
Managed libraries
    ↓
P/Invoke hoặc runtime native implementation
    ↓
Win32 API
    ↓
ntdll
    ↓
System call
    ↓
Kernel
```
# Hypervisor
hypervisor là một thành phần phần mềm đặc quyền cao dùng để ảo hóa tài nguyên máy tính và cô lập các hệ điều hành hoặc môi trường chạy.
Hyper‑V, VMware, VirtualBox, Xen và KVM là những ví dụ. Hypervisor có thể quản lý CPU, bộ nhớ, thiết bị và ngắt để nhiều máy ảo cùng chạy trên một máy vật lý.
Xét về cấp độ đặc quyền, Hypervisor hoạt động ở mức cao hơn cả Kernel của hệ điều hành.
Nhờ mức đặc quyền vượt trội này, Hypervisor không chỉ dùng để chạy nhiều hệ điều hành khách (Guest OS) mà còn có khả năng giám sát và bảo vệ trực tiếp hệ điều hành chủ (Host OS) ở cấp độ sâu hơn những gì bản thân Kernel có thể làm được.
## Virtualization-Based Security (VBS)
Dựa trên kiến trúc Hyper-V, Microsoft tích hợp một tập hợp các dịch vụ bảo mật mới vào Windows 10 gọi là Virtualization-Based Security (VBS). Các cơ chế này bao gồm:

- Device Guard: Cung cấp tính năng Hypervisor Code Integrity (HVCI) để kiểm soát chữ ký mã nguồn chặt chẽ hơn KMCS thông thường, cho phép tùy chỉnh chính sách chữ ký của cả mã user-mode và kernel-mode.

- Hyper Guard: Bảo vệ tính toàn vẹn của các đoạn mã và cấu trúc dữ liệu quan trọng thuộc Kernel và Hypervisor.

- Credential Guard: Ngăn chặn truy cập trái phép vào các thông tin xác thực (credential) và dữ liệu nhạy cảm của tài khoản domain, tích hợp cùng hệ thống sinh trắc học.

- Application Guard: Thiết lập một môi trường sandbox có mức độ cô lập cao để vận hành trình duyệt Microsoft Edge.

- Host Guardian và Shielded Fabric: Sử dụng vi mạch TPM ảo (v-TPM) để bảo vệ bản thân máy ảo không bị xâm nhập bởi cơ sở hạ tầng vật lý đang chạy nó.
## Kiến  trúc Virtual Trust Levels (VTLs)
Điểm cốt lõi của VBS là khả năng vô hiệu hóa các cuộc tấn công thông qua driver độc hại hoặc driver chứa lỗi, kể cả khi các mã độc này đã xâm nhập thành công vào Kernel của hệ điều hành. Cơ chế này được thực thi thông qua Virtual Trust Levels (VTLs) do Hypervisor quản lý:

- VTL 0: Môi trường có đặc quyền thấp, nơi chạy hệ điều hành thông thường và các thành phần của nó.

- VTL 1: Môi trường có đặc quyền cao hơn, nơi chạy các công nghệ bảo mật VBS.

Do VTL 1 được cô lập khỏi VTL 0, các mã độc chạy ở đặc quyền Kernel trong VTL 0 cũng không thể can thiệp hoặc sửa đổi dữ liệu nằm trong VTL 1.

VTLs hoạt động độc lập với các vòng đặc quyền (privilege rings) của vi xử lý vật lý. Bên trong mỗi VTL đều có đầy đủ môi trường user-mode và kernel-mode riêng biệt, và việc phân quyền truy cập xuyên suốt giữa các VTL được kiểm soát độc quyền bởi Hypervisor.
# firmware
Windows cần bảo vệ kernel và hypervisor, nhưng để làm được vậy, các thành phần đó phải được kiểm tra ngay từ lúc khởi động. Boot loader cũng cần được xác thực, nên hệ thống phải có một điểm bắt đầu đáng tin cậy. Theo sách, vai trò này thuộc về firmware UEFI:
- UEFI Secure Boot kiểm tra chữ ký của phần mềm khởi động trước khi cho phép nó chạy. Mục tiêu là ngăn boot component không đáng tin cậy được nạp từ đầu quá trình khởi động.
- TPM có thể ghi nhận (measure) các thành phần đã khởi chạy. Những phép đo này có thể dùng để kiểm tra trạng thái khởi động tại máy hoặc gửi đi để xác minh từ xa (attestation).
- Cập nhật và thu hồi chữ ký giúp xử lý phần mềm khởi động có lỗi hoặc bị xâm phạm; firmware cũng có thể nhận cập nhật.

Secure Boot xác minh thứ gì được phép khởi chạy; TPM ghi nhận quá trình khởi chạy để có thể đánh giá trạng thái.
# Objects and handles
Object là một đối tượng lúc chạy, được tạo theo một kiểu do hệ thống định nghĩa. Ví dụ: process, thread, file và event. Mỗi object có trạng thái và thuộc tính riêng; process có thể có PID, độ ưu tiên và liên kết tới access token.
Khác biệt cơ bản giữa một object trong Windows và một cấu trúc dữ liệu thông thường là cấu trúc bên trong của object được thiết kế dạng đóng kín (opaque).

- Mã chương trình không thể trực tiếp đọc hoặc thay đổi bộ nhớ bên trong của object.
- Mọi thao tác trích xuất hay cập nhật dữ liệu đều bắt buộc phải gọi thông qua một hàm dịch vụ đối tượng (object service).
- Thiết kế này giúp tách biệt phần lõi triển khai hệ thống khỏi các mã sử dụng nó, cho phép Windows thay đổi cách thức hoạt động bên trong theo thời gian mà không làm hỏng các phần mềm đang gọi tới đối tượng đó.
## Object Manager
Kernel có một thành phần chuyên trách là Object Manager, sử dụng object để thực thi 4 nhiệm vụ quản trị cốt lõi:
- Định danh: Cung cấp định dạng tên dễ đọc đối với con người cho các tài nguyên hệ thống.
- Chia sẻ: Quản lý việc dùng chung tài nguyên và dữ liệu giữa các tiến trình khác nhau.
- Bảo vệ: Kiểm soát truy cập, ngăn chặn việc sử dụng tài nguyên trái phép.
- Theo dõi tham chiếu (Reference tracking): Đếm số lượng liên kết đến đối tượng và tự động giải phóng vùng nhớ (deallocate) khi đối tượng không còn được sử dụng.
 
Handle là một tham chiếu mà process dùng để làm việc với object. Có thể hình dung handle như “vé truy cập” qua đó chương trình yêu cầu thao tác trên tài nguyên; quyền cụ thể phụ thuộc vào cách handle được mở hoặc tạo.
# Security
Hệ thống sử dụng ba cơ chế phân quyền đối với các đối tượng:
## Discretionary Access Control (Kiểm soát truy cập tùy ý - DAC):
Cơ chế này cho phép chủ sở hữu tài nguyên cấp hoặc từ chối quyền truy cập dựa trên danh sách kiểm soát truy cập (Access Control List - ACL). Khi một tiến trình gọi đối tượng, hệ thống sẽ đối chiếu Security Context (ngữ cảnh bảo mật) của tiến trình đó với ACL.

Từ Windows 8 và Server 2012, cơ chế này được nâng cấp với Dynamic Access Control (Attribute-based access control). Thay vì cấp quyền tĩnh theo từng user/group, quyền được cấp dựa trên các thuộc tính (claims) như "Cấp độ: Tuyệt mật". Hệ thống tự động phân tích các thuộc tính này qua Active Directory và SQL, loại bỏ thao tác quản lý nhóm phân cấp thủ công.
# Privileged Access Control (Kiểm soát truy cập đặc quyền):
Cung cấp cơ chế ghi đè DAC khi cần thiết.

Áp dụng khi quản trị viên (Administrator) cần tiếp quản quyền sở hữu (Take Ownership) các tệp tin của những tài khoản người dùng không còn tồn tại trên hệ thống để thực hiện thay đổi quyền (rights).
## Mandatory Integrity Control (Kiểm soát toàn vẹn bắt buộc - MIC):
Hoạt động như một lớp bảo mật bổ sung để thiết lập giới hạn ngay bên trong cùng một tài khoản người dùng.

MIC được sử dụng để cách ly các tiến trình (ví dụ: Protected Mode trong trình duyệt) hoặc ngăn chặn các tiến trình đang chạy ở quyền chuẩn can thiệp vào đối tượng của tiến trình đang chạy bằng quyền quản trị viên cấp cao (Elevated Administrator), làm nền tảng cho User Account Control (UAC).
# Kiến trúc AppContainer (Sandboxing)
Được giới thiệu từ Windows 8, AppContainer là một môi trường cách ly (sandbox) dùng để lưu trữ các Windows Apps (như Microsoft Edge).

Tiến trình bên trong AppContainer bị cô lập hoàn toàn với các AppContainer khác và với các ứng dụng thông thường ngoài hệ thống.

Mã chạy trong AppContainer chỉ có thể giao tiếp với hệ thống thông qua các tiến trình trung gian (brokers) và các quy ước nghiêm ngặt (contracts) do Windows Runtime cung cấp.

Việc triển khai kiến trúc AppContainer bắt buộc các nhà phát triển chuyển đổi mô hình lập trình từ dạng đơn tiến trình đa luồng (multithreaded single-process) sang mô hình đa tiến trình (multi-process).
# Registry
Registry là một cơ sở dữ liệu hệ thống (system database) của Windows, được sử dụng để lưu trữ các thông tin thiết yếu phục vụ cho quá trình vận hành hệ điều hành. Các loại dữ liệu chính bao gồm:
- Thông tin khởi động và cấu hình phần cứng.
- Cài đặt phần mềm áp dụng trên toàn hệ thống (system-wide software settings) để điều khiển hoạt động của Windows.
- Cơ sở dữ liệu bảo mật (security database).
- Cấu hình riêng biệt cho từng tài khoản người dùng (per-user configuration settings).
 
# Code inject
Quá trình làm : 
```
OpenProcess
    ↓
VirtualAllocEx
    ↓
WriteProcessMemory
    ↓
CreateRemoteThread
```
Về mặt khái niệm:
```
1. Lấy handle tới process đích
2. Cấp phát memory trong process đích
3. Ghi dữ liệu/code vào vùng đó
4. Tạo thread trong process đích
```
Để lấy handle của 1 process , ta sẽ dùng `OpenProcess`
```cpp=
HANDLE hProcess = OpenProcess(
	PROCESS_ALL_ACCESS, // Defines access rights
	FALSE, // Target handle will not be inhereted
	DWORD(atoi(argv[1])) // Local process supplied by command-line arguments 
);
```
Dùng `VirtualAllocEx` để cấp phát một vùng bộ nhớ với các quyền truy cập được định nghĩa (ví dụ: PAGE_EXECUTE_READWRITE).
```cpp=
remoteBuffer = VirtualAllocEx(
	hProcess, // Opened target process
	NULL, 
	sizeof payload, // Region size of memory allocation
	(MEM_RESERVE | MEM_COMMIT), // Reserves and commits pages
	PAGE_EXECUTE_READWRITE // Enables execution and read/write access to the commited pages
);
```
Dùng `WriteProcessMemory` để ghi payload vào vùng nhớ được cấp phát
```cpp=
WriteProcessMemory(
	hProcess, // Opened target process
	remoteBuffer, // Allocated memory region
	payload, // Data to write
	sizeof payload, // byte size of data
	NULL
);
```
Để thực thi ta sẽ dùng `CreateRemoteThread` : Dùng để khởi tạo một luồng thực thi payload trực tiếp từ vùng bộ nhớ nội bộ của tiến trình.
```cpp=
remoteThread = CreateRemoteThread(
	hProcess, // Opened target process
	NULL, 
	0, // Default size of the stack
	(LPTHREAD_START_ROUTINE)remoteBuffer, // Pointer to the starting address of the thread
	NULL, 
	0, // Ran immediately after creation
	NULL
);
```
# Tổng kết
| Khái niệm      | Vai trò                                     |
| -------------- | ------------------------------------------- |
| Process        | Không gian chứa tài nguyên của chương trình |
| Thread         | Thành phần thực thi code                    |
| PEB            | Thông tin process ở user mode               |
| TEB            | Thông tin riêng của thread                  |
| Virtual Memory | Không gian địa chỉ riêng của process        |
| DLL            | Module code được load động                  |
| PE Header      | Mô tả cấu trúc EXE/DLL                      |
| IAT            | Chứa địa chỉ các API được import            |
| EAT            | Danh sách function DLL export               |
| Handle         | Tham chiếu tới kernel object                |
| ntdll.dll      | Cầu nối gần nhất giữa user mode và syscall  |
| EPROCESS       | Cấu trúc process ở kernel                   |
| ETHREAD        | Cấu trúc thread ở kernel                    |

```
1. Người dùng chạy program.exe
2. Windows kiểm tra định dạng PE
3. Loader tạo virtual address space
4. Map các section của EXE
5. Load DLL phụ thuộc
6. Resolve Import Address Table
7. Thực hiện relocation nếu cần
8. Thiết lập PEB
9. Tạo primary thread và TEB
10. Chuẩn bị stack
11. Chạy TLS callbacks nếu có
12. Chuyển tới entry point
13. Chương trình gọi Windows API
14. ntdll chuyển yêu cầu thành system call
15. Kernel xử lý yêu cầu
```
Mối liên hệ 
```
1. File PE nằm trên ổ đĩa
            ↓
2. Windows loader tạo process
            ↓
3. Process có private virtual address space
            ↓
4. EXE và DLL được map vào address space
            ↓
5. PEB lưu thông tin process và module
            ↓
6. Windows tạo primary thread
            ↓
7. Thread có TEB, stack và CPU context
            ↓
8. Scheduler cho thread chạy trên CPU
            ↓
9. Code gọi Win32 API
            ↓
10. API có thể đi qua ntdll
            ↓
11. System call chuyển sang kernel mode
            ↓
12. Kernel kiểm tra token và handle
            ↓
13. Kernel thao tác memory, file hoặc hardware
            ↓
14. Kết quả trả về user mode
```
