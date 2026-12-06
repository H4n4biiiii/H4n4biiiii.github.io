# PE FILE
# Tổng quan
Định dạng PE (Portable Executable) là cấu trúc tệp tiêu chuẩn được sử dụng bởi hệ điều hành Windows cho các tệp thực thi (executable), tệp đối tượng (object code), tệp thư viện liên kết động (DLL) và tệp trình điều khiển cốt lõi (SYS). Định dạng này chứa các thông tin cần thiết để Windows OS Loader có thể quản lý và ánh xạ nội dung tệp vào không gian bộ nhớ ảo.
Các thuật ngữ cần chú ý:
- `VA (Virtual Address)` là địa chỉ ảo khi chương trình được load vào bộ nhớ.
- `Base address` là địa chỉ cơ sở khi chương trình được nạp vào bộ nhớ.
- `RVA (Ralative Virtual Address)`: Khoảng cách (độ lệch) từ ImageBase đến vị trí của dữ liệu sau khi đã được nạp lên RAM. Đây là thông số quan trọng nhất vì nó độc lập với ImageBase (hệ điều hành có thể đổi ImageBase qua cơ chế ASLR, nhưng RVA luôn cố định)., giá trị này được tính toán như sau:
    -    RVA = VA – Base Address
- `File offset` là thuật ngữ dùng để chỉ vị trí của một trường, hoặc một giá trị trong raw file.
    -    File_offset = (RVA – pSect->VirtualAddress) + pSect->PointerToRawData
- `Section`: Các vùng bộ nhớ trong file PE chứa dữ liệu cụ thể.
- `IAT(Import Address Table)`: là 1 bảng sử dụng để lưu trữ địa chỉ của các API mà chương trình gọi trong lúc thực thi. Điều này giúp thuận tiện hơn trong quá trình trong việc quản lý, truy xuất, resolve, … các API so với việc địa chỉ được lưu 1 cách rời rạc.
# Cấu trúc của PE file:![image-260](https://hackmd.io/_uploads/rJJprF2O-x.png)
## DOS MZ Header
- `DOS MZ Header` là 64 bytes đầu tiên của PE file. Vùng này được dùng  trong trường hợp chương trình chạy trên nền DOS, hệ điều hành DOS nhận biết đây là một file thực thi hợp lệ và sẽ thực thi nội dung trong phần DOS STUB.
    -    DOS stub: chỉ là một chương trình DOS EXE nhỏ hiển thị một thông báo lỗi, là phần để tương thích với Windows 16bit.
![image](https://hackmd.io/_uploads/SyvFoFhu-l.png)

Cấu trúc của `DOS Header`
![image](https://hackmd.io/_uploads/S1QC_Fh_Wl.png)

Trong đó chúng ta cần quan tâm tới hai trường:
- `e_magic`: Chữ ký của PE file, giá trị: 4Dh, 5Ah (Ký tự “MZ”, tên của người sáng lập MS-DOS: Mark Zbikowsky). Giá trị này đánh dấu một DOS Header hợp lệ và được phép thực thi tiếp.
`e_lfanew`: là một DWORD nằm ở cuối cùng của DOS Header, là trường chứa offset bắt đầu của PE header.
## PE Header
Đây là cấu trúc trung tâm của tệp PE, được định vị thông qua giá trị `e_lfanew`.
![image](https://hackmd.io/_uploads/SJ_zk93uZx.png)
PE Header là thuật ngũ chung đại diện cho một cấu trúc được đặt tên là `IMAGE_NT_HEADERS`. Cấu trúc này bao gồm những thông tin thiết yếu được sử dụng bởi loader.Cấu trúc này gồm 3 phần được định nghĩa trong windows.inc như sau:
**Signature**
- Chữ ký 4 byte xác nhận định dạng PE, luôn có giá trị là 0x00004550 (ký tự ASCII PE\0\0).
  
**File Header:**
![image](https://hackmd.io/_uploads/SJJj2K2u-e.png)
Ở đây , ta quan tâm đến các trường sau:
    - `Machine`: Giá trị nguyên (2 byte) xác định kiến trúc tập lệnh vi xử lý mà tệp hỗ trợ (ví dụ: 0x014C cho x86, 0x8664 cho x64/AMD64, 0x01C0 cho ARM).
    - `Number of Sections`: số lượng section trong section table.
    - `SizeOfOptionalHeader`: kích thước của Optional header.
    - `Characteristics`: xác định đặc điểm của file (exe, dll, …).
Minh họa bằng calc.exe:
![image](https://hackmd.io/_uploads/r1pjMqh_-e.png)

**Optional Header**
- bao gồm 224 bytes tiếp theo sau FILE_HEADER. Cấu trúc này được định nghĩa trong windows.inc, đây là phần chứa thông tin về sơ đồ logic trong PE file. Dưới đây là danh sách các trường trong cấu trúc này, đồng thời sẽ đưa ra một số chỉ dẫn về thông tin của một số trường cần quan tâm khi muốn chỉnh sửa file.
![image](https://hackmd.io/_uploads/BkeJN5n_-x.png)
Trong đó có những trường quan trọng sau :
- `Magic`: xác định là file 32 bit (0B 01) hay 64 bit (0B 20)
- `AddressOfEntryPoint`: chứa địa chỉ ảo tương đối (RVA) của câu lệnh đầu tiên sẽ được thực thi khi chương trình PE loader sẵn sàng để chạy PE File (.text). Nếu muốn chương trình bắt đầu từ một địa chỉ khác (để thực thi câu lệnh với mục đích khác) thì cần thay đổi địa chỉ này về địa chỉ tương đối của câu lệnh muốn thực thi.
- `ImageBase`: địa chỉ nạp được ưu tiên cho PE File (thường là 0x00400000 đối với tệp EXE).
- `Section Alignment`: Phần liên kết của các Section trong bộ nhớ. Tức là một section luôn luôn được bắt đầu bằng bội số của `sectionAlignment`. Ví dụ: `sectionAlignment` là 1000h, section đầu tiên bắt đầu ở vị trí 401000h và kích thước là 10h, section tiếp theo sẽ bắt đầu tại địa chỉ 402000h.
- `File Alignment`: Phần liên kết của các Section trong File. Tương tự như `SectionAlignment` nhưng áp dụng với file.
- `SizeOfImage`: Toàn bộ kích thước của Pe image trong bộ nhớ, là tổng của tất cả các headers và sections được liên kết tới Section Alignment
- `SizeOfHeaders`: Kích thước của tất cả các headers + section table = kích thước file trừ đi tổng kích thước của các section trong file.
- `Data Directory`: Mảng gồm 16 cấu trúc dữ liệu (IMAGE_DATA_DIRECTORY), mỗi cấu trúc chứa địa chỉ RVA và kích thước trỏ tới các bảng cấu trúc dữ liệu đặc biệt như:
    - `Export Table`: Danh sách các hàm tệp này cung cấp cho tệp khác gọi.
    - `Import Table`: Danh sách các hàm và thư viện DLL ngoại vi mà tệp này cần sử dụng.
    - `Resource Table`: Chứa tài nguyên biểu tượng (icon), hội thoại, chuỗi ký tự.
## Section Table và Section
- `Section Table` nằm ngay sau `Optional Header`. Nó là một mảng các cấu trúc `IMAGE_SECTION_HEADER`, mỗi phần tử mô tả một vùng bộ nhớ (section) cụ thể của tệp. Các trường quan trọng trong mỗi `Section Header` bao gồm RVA của section, kích thước thực trên đĩa (SizeOfRawData), kích thước khi nạp vào bộ nhớ (VirtualSize) và các quyền truy cập bộ nhớ (Characteristics như Read, Write, Execute).
 
**Section Header**
![image](https://hackmd.io/_uploads/H1zUUcn_-x.png)
Ta có Các trường quan trọng sau:
- `VirtualSize`: Kích thước thật sự của dữ liệu trên section tính theo byte, giá trị này có thể nhỏ hơn kích thước trên ổ đĩa (SizeOfRawData)
- `VirtualAddress`: RVA của section, là giá trị để ánh xạ khi section được load lên bộ nhớ
- `SizeOfRawData`: Kích thước section data trên ổ đĩa
- `PointerToRawData`: là offset từ vị trí đầu file tới section data.
- `Characteristics`: đặc tính của section: thực thi, dữ liệu khởi tạo.

**PE Sections**
Section chứa các nội dung chính của file, bao gồm code, data, resources, và các thông tin thực thi khác. Mỗi section sẽ 40 bytes và được chia thành hai phần: header, data. Các Sections:
- `.text`: Chứa mã máy lệnh thực thi (Executable code)
- `.data`: Chứa dữ liệu đã được khởi tạo (Initialized data)
- `.rdat`: Dữ liệu chỉ đọc
- `.bss` : Biến toàn cục/tĩnh chưa khởi tạo (Uninitialized data)
- `.idata:(Import Data)`: Chứa Import Directory và Import Address Table (IAT). Bảng này lưu trữ thông tin về các thư viện động (DLL) và các hàm ngoại vi mà chương trình yêu cầu. Windows loader sẽ phân tích section này để phân giải địa chỉ thực tế của các hàm API vào IAT tại runtime.
- `.edata (Export Data)`: Chứa Export Directory. Thường xuất hiện trong các tệp DLL, section này định nghĩa danh sách các hàm và biến mà tệp hiện tại cho phép các chương trình hoặc DLL khác gọi đến.
- `.rsrc (Resource)`: Chứa các tài nguyên tĩnh (resources) như icon, cấu hình manifest, hoặc hình ảnh.
- `.reloc`: Chứa Base Relocation Table. Nếu PE file không thể được nạp vào địa chỉ bộ nhớ cơ sở (ImageBase) mặc định do xung đột (ASLR hoặc không gian nhớ đã bị chiếm dụng), Windows loader sẽ sử dụng thông tin trong section này để điều chỉnh lại các địa chỉ bộ nhớ tuyệt đối (hardcoded addresses) bên trong mã máy.
- `.tls`: Chứa dữ liệu khởi tạo cho các luồng. Khi chương trình tạo ra một luồng (thread) mới, hệ điều hành sẽ trích xuất thông tin từ section này để cấp phát một vùng nhớ riêng biệt biệt lập cho các biến cục bộ của luồng đó.
- `.pdata (Procedure Data)`: Chứa một mảng các cấu trúc thông tin về xử lý ngoại lệ (exception handling) áp dụng cho các kiến trúc 64-bit (x64, ARM) hoặc hàm không dùng con trỏ khung (frame pointer). Hệ thống dùng nó để xác định luồng thực thi khi xảy ra lỗi.
## Import Descriptor
- Đây là một cấu trúc dữ liệu nằm bên trong tệp PE (cụ thể là thuộc phần Import Directory).
- Nó đóng vai trò lưu trữ danh sách các tệp DLL và các hàm API cụ thể mà tệp PE đó yêu cầu Windows Loader nạp vào không gian bộ nhớ của tiến trình khi tệp bắt đầu thực thi.
Ví dụ:
![image](https://hackmd.io/_uploads/rytgyn2_bl.png)
- Bảng Import (Import Directory), được xác định qua IMAGE_DIRECTORY_ENTRY_IMPORT trong Optional Header, trỏ tới một mảng các cấu trúc IMAGE_IMPORT_DESCRIPTOR. Mỗi phần tử trong mảng này đại diện cho một DLL độc lập. Mảng được kết thúc bằng một cấu trúc null (nơi tất cả các trường dữ liệu đều bằng 0).
- ![import_table_1](https://hackmd.io/_uploads/Bylwk23O-l.gif)

Các trường quan trọng:
- `OriginalFirstThunk`:
    - Đây là địa chỉ tương đối trỏ đến mảng Import Lookup Table (ILT) (còn gọi là Import Name Table - INT).
    - ILT là một mảng các cấu trúc IMAGE_THUNK_DATA. Mảng này chứa dữ liệu tĩnh dùng để xác định từng hàm cần import từ DLL tương ứng. Việc định danh hàm có thể được thực hiện thông qua tên hàm (cấu trúc IMAGE_IMPORT_BY_NAME) hoặc thông qua số thứ tự (Ordinal). Mảng này kết thúc bằng một phần tử null.
- `FirstThunk`: 
    - Là địa chỉ tương đối trỏ đến mảng Import Address Table (IAT).
    - Trạng thái trên đĩa (Unloaded): IAT có cấu trúc và nội dung hoàn toàn giống với ILT, chứa các RVA trỏ đến tên hoặc Ordinal của hàm.
    - Trạng thái trên bộ nhớ (Loaded): Khi Windows Loader nạp tệp PE, nó phân tích ILT để tìm các hàm yêu cầu, nạp DLL (Name) vào không gian địa chỉ của tiến trình, và sử dụng cơ chế phân giải (như GetProcAddress) để lấy địa chỉ ảo tuyệt đối (Virtual Address - VA) của từng hàm. Sau đó, Loader sẽ ghi đè các địa chỉ VA thực tế này vào các mục tương ứng bên trong IAT. 
# Viết 1 chương trình PE parser bằng C/C++
## Thiết lập các cấu trúc dữ liệu và hằng số
- Để xây dựng một PE parser từ đầu bằng C/C++, bước đầu tiên là định nghĩa các cấu trúc dữ liệu mô tả trực tiếp định dạng nhị phân của file PE.
- Mục đích của việc này là để chuẩn hóa và đảm bảo kích thước cấp phát bộ nhớ luôn cố định, không bị phụ thuộc vào trình biên dịch (compiler) hay kiến trúc phần cứng (x86 hay x64).
- Các kiểu dữ liệu:
```cpp=
typedef unsigned char BYTE;
typedef unsigned short WORD;
typedef unsigned long DWORD;
typedef unsigned long long QWORD;
typedef unsigned long LONG;
typedef __int64 LONGLONG;
typedef unsigned __int64 ULONGLONG;
```
Các hằng số:
```cpp=
#define ___IMAGE_NT_OPTIONAL_HDR32_MAGIC       0x10b //xác định file thực thi được biên dịch cho kiến trúc 32-bit (PE32).
#define ___IMAGE_NT_OPTIONAL_HDR64_MAGIC       0x20b // xác định file thực thi được biên dịch cho kiến trúc 64-bit (PE32+).
#define ___IMAGE_NUMBEROF_DIRECTORY_ENTRIES    16 //Số lượng các phần tử trong mảng Data Directories.
#define ___IMAGE_DOS_SIGNATURE                 0x5A4D //Đây là chữ ký "MZ"

#define ___IMAGE_DIRECTORY_ENTRY_EXPORT          0 //Export Directory. Trỏ đến danh sách các hàm/biến mà file này (thường là DLL) cung cấp cho các file khác sử dụng.
#define ___IMAGE_DIRECTORY_ENTRY_IMPORT          1 // Import Directory. Trỏ đến danh sách các thư viện (DLL) và hàm ngoại vi mà file này cần hệ điều hành nạp vào để hoạt động.
#define ___IMAGE_DIRECTORY_ENTRY_RESOURCE        2 // Resource Directory. Chứa dữ liệu tĩnh như icon, cursor, menu, hộp thoại, hoặc version info.
#define ___IMAGE_DIRECTORY_ENTRY_EXCEPTION       3 // Exception Directory. Chứa bảng xử lý ngoại lệ tĩnh (chủ yếu dùng cho kiến trúc x64).
#define ___IMAGE_DIRECTORY_ENTRY_SECURITY        4 // Security Directory. Trỏ đến khu vực chứa chứng chỉ số (digital signature) dùng để xác thực file. Phần này tính bằng File Offset thay vì RVA.
#define ___IMAGE_DIRECTORY_ENTRY_BASERELOC       5 // Base Relocation Table. Chứa danh sách các địa chỉ cần được hệ điều hành tính toán và điều chỉnh lại nếu file không được nạp vào địa chỉ Image Base ưu tiên.
#define ___IMAGE_DIRECTORY_ENTRY_DEBUG           6 // Debug Directory. Chứa thông tin phục vụ quá trình gỡ lỗi
#define ___IMAGE_DIRECTORY_ENTRY_ARCHITECTURE    7  
#define ___IMAGE_DIRECTORY_ENTRY_GLOBALPTR       8
#define ___IMAGE_DIRECTORY_ENTRY_TLS             9 // Thread Local Storage. Cấu trúc khởi tạo dữ liệu riêng biệt cho từng luồng (thread) mới được tạo.
#define ___IMAGE_DIRECTORY_ENTRY_LOAD_CONFIG    10
#define ___IMAGE_DIRECTORY_ENTRY_BOUND_IMPORT   11
#define ___IMAGE_DIRECTORY_ENTRY_IAT            12 // Import Address Table – lưu địa chỉ đã resolve của các hàm import
#define ___IMAGE_DIRECTORY_ENTRY_DELAY_IMPORT   13
#define ___IMAGE_DIRECTORY_ENTRY_COM_DESCRIPTOR 14

#define ___IMAGE_SIZEOF_SHORT_NAME              8 // Kích thước tối đa bằng byte dành cho trường tên (Name) của một section
#define ___IMAGE_SIZEOF_SECTION_HEADER          40 // Kích thước tổng cộng tính bằng byte của một cấu trúc định nghĩa Section Header
```
Các Cấu trúc:
**_IMAGE_DOS_HEADER**
```cpp=
typedef struct _IMAGE_DOS_HEADER {
    WORD   e_magic;                     // Magic number (0x5A4D - "MZ")
    WORD   e_cblp;                      // Bytes on last page of file
    WORD   e_cp;                        // Pages in file
    WORD   e_crlc;                      // Relocations
    WORD   e_cparhdr;                   // Size of header in paragraphs
    WORD   e_minalloc;                  // Minimum extra paragraphs needed
    WORD   e_maxalloc;                  // Maximum extra paragraphs needed
    WORD   e_ss;                        // Initial (relative) SS value
    WORD   e_sp;                        // Initial SP value
    WORD   e_csum;                      // Checksum
    WORD   e_ip;                        // Initial IP value
    WORD   e_cs;                        // Initial (relative) CS value
    WORD   e_lfarlc;                    // File address of relocation table
    WORD   e_ovno;                      // Overlay number
    WORD   e_res[4];                    // Reserved words
    WORD   e_oemid;                     // OEM identifier (for e_oeminfo)
    WORD   e_oeminfo;                   // OEM information; e_oemid specific
    WORD   e_res2[10];                  // Reserved words
    LONG   e_lfanew;                    // File address of new exe header (NT Headers)
} IMAGE_DOS_HEADER;
```
**__IMAGE_DATA_DIRECTORY**
```cpp=
typedef struct __IMAGE_DATA_DIRECTORY {
    DWORD   VirtualAddress; // : Chứa địa chỉ ảo tương đối (RVA), trỏ đến vị trí bộ nhớ nơi bảng dữ liệu (như Import Table, Export Table, Resource Table) bắt đầu sau khi file PE được nạp vào bộ nhớ ảo.
    DWORD   Size; // Tổng kích thước của bảng dữ liệu đó, tính bằng byte.
} ___IMAGE_DATA_DIRECTORY, * ___PIMAGE_DATA_DIRECTORY;
```
**IMAGE_OPTIONAL_HEADER và  __IMAGE_OPTIONAL_HEADER64**
```cpp=
typedef struct __IMAGE_OPTIONAL_HEADER {
    WORD    Magic;
    BYTE    MajorLinkerVersion;
    BYTE    MinorLinkerVersion;
    DWORD   SizeOfCode;
    DWORD   SizeOfInitializedData;
    DWORD   SizeOfUninitializedData;
    DWORD   AddressOfEntryPoint;
    DWORD   BaseOfCode;
    DWORD   BaseOfData;
    DWORD   ImageBase;
    DWORD   SectionAlignment;
    DWORD   FileAlignment;
    WORD    MajorOperatingSystemVersion;
    WORD    MinorOperatingSystemVersion;
    WORD    MajorImageVersion;
    WORD    MinorImageVersion;
    WORD    MajorSubsystemVersion;
    WORD    MinorSubsystemVersion;
    DWORD   Win32VersionValue;
    DWORD   SizeOfImage;
    DWORD   SizeOfHeaders;
    DWORD   CheckSum;
    WORD    Subsystem;
    WORD    DllCharacteristics;
    DWORD   SizeOfStackReserve;
    DWORD   SizeOfStackCommit;
    DWORD   SizeOfHeapReserve;
    DWORD   SizeOfHeapCommit;
    DWORD   LoaderFlags;
    DWORD   NumberOfRvaAndSizes;
    ___IMAGE_DATA_DIRECTORY DataDirectory[___IMAGE_NUMBEROF_DIRECTORY_ENTRIES];
} ___IMAGE_OPTIONAL_HEADER32, * ___PIMAGE_OPTIONAL_HEADER32;
```
```cpp=
typedef struct __IMAGE_OPTIONAL_HEADER64 {
    WORD        Magic;
    BYTE        MajorLinkerVersion;
    BYTE        MinorLinkerVersion;
    DWORD       SizeOfCode;
    DWORD       SizeOfInitializedData;
    DWORD       SizeOfUninitializedData;
    DWORD       AddressOfEntryPoint;
    DWORD       BaseOfCode;
    ULONGLONG   ImageBase;
    DWORD       SectionAlignment;
    DWORD       FileAlignment;
    WORD        MajorOperatingSystemVersion;
    WORD        MinorOperatingSystemVersion;
    WORD        MajorImageVersion;
    WORD        MinorImageVersion;
    WORD        MajorSubsystemVersion;
    WORD        MinorSubsystemVersion;
    DWORD       Win32VersionValue;
    DWORD       SizeOfImage;
    DWORD       SizeOfHeaders;
    DWORD       CheckSum;
    WORD        Subsystem;
    WORD        DllCharacteristics;
    ULONGLONG   SizeOfStackReserve;
    ULONGLONG   SizeOfStackCommit;
    ULONGLONG   SizeOfHeapReserve;
    ULONGLONG   SizeOfHeapCommit;
    DWORD       LoaderFlags;
    DWORD       NumberOfRvaAndSizes;
    ___IMAGE_DATA_DIRECTORY DataDirectory[___IMAGE_NUMBEROF_DIRECTORY_ENTRIES];
} ___IMAGE_OPTIONAL_HEADER64, * ___PIMAGE_OPTIONAL_HEADER64;
```
Các đoạn trên có tác dụng cung cấp các tham số cấu hình bắt buộc để hệ điều hành (Windows Loader) thiết lập không gian bộ nhớ ảo, quyền thực thi, và ánh xạ (map) file nhị phân từ ổ đĩa cứng vào RAM.
Trong đó có các trường quan trọng sau:
- `magic` : Xác định 32-bit hay 64-bit.
- `AddressOfEntryPoint`: Chứa địa chỉ RVA (Relative Virtual Address) trỏ tới byte lệnh đầu tiên được thực thi khi OS nạp file.
- `SectionAlignment`: Kích thước ranh giới căn chỉnh của các section khi nạp vào RAM (thường là 0x1000 bytes).
- `FileAlignment`: Kích thước ranh giới căn chỉnh của các section khi lưu trên ổ đĩa vật lý (thường là 0x200 bytes).
- `ImageBase` : Địa chỉ cơ sở ưu tiên
- `SizeOfImage`: Kích thước tổng cộng của file PE
- `SizeOfHeaders`: : Kích thước tổng cộng của DOS Header, PE Header, và toàn bộ Section Headers.
- `DataDirectory[]`: bảng phần tử chứa RVA và size cho các bảng phụ như Import Table, Export Table, Relocations, Resources…
 
**__IMAGE_FILE_HEADER**
```cpp=
typedef struct __IMAGE_FILE_HEADER {
    WORD    Machine;
    WORD    NumberOfSections;
    DWORD   TimeDateStamp;
    DWORD   PointerToSymbolTable;
    DWORD   NumberOfSymbols;
    WORD    SizeOfOptionalHeader;
    WORD    Characteristics;
} ___IMAGE_FILE_HEADER, * ___PIMAGE_FILE_HEADER;
```
- Đây là phần File Header trong PE.
- Chứa thông tin như số lượng section, loại máy, thời gian build, …
**IMAGE_NT_HEADERS64 và __IMAGE_NT_HEADERS**
```cpp=
typedef struct __IMAGE_NT_HEADERS64 {
    DWORD Signature;
    ___IMAGE_FILE_HEADER FileHeader;
    ___IMAGE_OPTIONAL_HEADER64 OptionalHeader;
} ___IMAGE_NT_HEADERS64, * ___PIMAGE_NT_HEADERS64;

typedef struct __IMAGE_NT_HEADERS {
    DWORD Signature;
    ___IMAGE_FILE_HEADER FileHeader;
    ___IMAGE_OPTIONAL_HEADER32 OptionalHeader;
} ___IMAGE_NT_HEADERS32, * ___PIMAGE_NT_HEADERS32;
```
- Phần header chính của PE file.
- Nếu `OptionalHeader.Magic == 0x20b` → dùng `IMAGE_NT_HEADERS64`
 
**IMAGE_IMPORT_DESCRIPTOR**
```cpp=
typedef struct __IMAGE_IMPORT_DESCRIPTOR {
    union {
        DWORD   Characteristics;     
        DWORD   OriginalFirstThunk; // : RVA trỏ đến bảng Import Lookup Table (ILT)
    } DUMMYUNIONNAME;
    DWORD   TimeDateStamp;
    DWORD   ForwarderChain;
    DWORD   Name;
    DWORD   FirstThunk;        // RVA trỏ đến bảng Import Address Table (IAT).
} ___IMAGE_IMPORT_DESCRIPTOR, * ___PIMAGE_IMPORT_DESCRIPTOR;
```
- Cấu trúc này đại diện cho thông tin của một thư viện liên kết động (DLL) được import vào file PE.
 
**IMAGE_IMPORT_BY_NAME**
```cpp=
typedef struct __IMAGE_IMPORT_BY_NAME {
    WORD    Hint;
    char   Name[100];
} ___IMAGE_IMPORT_BY_NAME, * ___PIMAGE_IMPORT_BY_NAME
```
Cấu trúc này lưu trữ thông tin của một hàm cụ thể được import từ DLL thông qua tên hàm
**__IMAGE_BASE_RELOCATION**
```cpp=
typedef struct __IMAGE_BASE_RELOCATION {
    DWORD   VirtualAddress;
    DWORD   SizeOfBlock;
} ___IMAGE_BASE_RELOCATION, * ___PIMAGE_BASE_RELOCATION;
```
Cấu trúc này đóng vai trò là Header của bảng Base Relocation Table.
**IMAGE_SECTION_HEADER**
```cpp=
typedef struct __IMAGE_SECTION_HEADER {
    BYTE    Name[___IMAGE_SIZEOF_SHORT_NAME];
    union {
        DWORD   PhysicalAddress;
        DWORD   VirtualSize;
    } Misc;
    DWORD   VirtualAddress;
    DWORD   SizeOfRawData;
    DWORD   PointerToRawData;
    DWORD   PointerToRelocations;
    DWORD   PointerToLinenumbers;
    WORD    NumberOfRelocations;
    WORD    NumberOfLinenumbers;
    DWORD   Characteristics;
} ___IMAGE_SECTION_HEADER, * ___PIMAGE_SECTION_HEADER;
```
- Mỗi section trong PE được mô tả bằng một struct này.
 
Chứa thông tin về :
- Section nằm ở đâu trong file
- Section được map vào đâu trong RAM
- Kích thước bao nhiêu
- Có quyền gì (R/W/X)
 
**RICH_HEADER_INFO**
```cpp=
typedef struct __RICH_HEADER_INFO {
    int size;
    char* ptrToBuffer;
    int entries;
} RICH_HEADER_INFO, * PRICH_HEADER_INFO;
```
- size: kích thước của  Rich Header 
- ptrToBuffer: con trỏ trỏ đến buffer chứa thông tin của rich header
- entries: số mục của  Rich Header.
 
**RICH_HEADER_ENTRY**
```cpp=
typedef struct __RICH_HEADER_ENTRY {
    WORD  prodID;
    WORD  buildID;
    DWORD useCount;
} RICH_HEADER_ENTRY, * PRICH_HEADER_ENTRY;
```
Mỗi cấu trúc này có kích thước 8 byte, chứa metadata về một công cụ tham gia vào quá trình biên dịch file:
- `prodID` :Mã định danh của công cụ
- `buildID` : Mã phiên bản (build number) cụ thể của công cụ được sử dụng.
- `useCount`: Số lần công cụ đó được sử dụng trong quá trình build file.
 
**RICH_HEADER**
```cpp=
typedef struct __RICH_HEADER {
    PRICH_HEADER_ENTRY entries;
} RICH_HEADER, * PRICH_HEADER;
```
Trỏ đến `__RICH_HEADER_ENTRY`, cấu trúc này cho phép lập trình viên truy xuất vào danh sách các công cụ biên dịch được lưu trong file.
**ILT_ENTRY_32 và __ILT_ENTRY_64** 
```cpp=
typedef struct __ILT_ENTRY_32 {
    union {
        DWORD ORDINAL : 16;
        DWORD HINT_NAME_TABE : 32;
        DWORD ORDINAL_NAME_FLAG : 1;
    } FIELD_1;
} ILT_ENTRY_32, * PILT_ENTRY_32;
```
```cpp=
typedef struct __ILT_ENTRY_64 {
    union {
        DWORD ORDINAL : 16;
        DWORD HINT_NAME_TABE : 32;
    } FIELD_2;
    DWORD ORDINAL_NAME_FLAG : 1;
} ILT_ENTRY_64, * PILT_ENTRY_64;
```
Cấu trúc này đại diện cho một phần tử (entry) nằm trong bảng Import Lookup Table (ILT) hoặc Import Address Table (IAT) trước khi được hệ điều hành nạp.
- `ORDINAL_NAME_FLAG : 1` : Nếu bit này bằng 1: Hàm được import thông qua số thứ tự (Import by Ordinal), nếu bit này bằng 0: Hàm được import thông qua tên (Import by Name).
- `ORDINAL : 16` :Nếu `ORDINAL_NAME_FLAG` bằng 1, hệ thống sẽ sử dụng 16 bit này làm số thứ tự để tìm kiếm hàm trong thư viện DLL (bỏ qua tên).
- `HINT_NAME_TABE : 32`: offset đến vùng chứa tên hàm cần import (từ .idata).
 
**BASE_RELOC_ENTRY**
```cpp=
typedef struct __BASE_RELOC_ENTRY {
    WORD OFFSET : 12;
    WORD TYPE : 4;
} BASE_RELOC_ENTRY, * PBASE_RELOC_ENTRY;
```
Đây là cấu trúc đại diện cho một phần tử (entry) cụ thể nằm bên trong bảng Base Relocation Table của file PE.
## Class và Constructor
### PE64FILE
```cpp=
class PE64FILE
{
public:
    PE64FILE(char* _NAME, FILE* Ppefile); // Hàm khởi tạo (Constructor). Cần truyền vào chuỗi chứa tên file và một con trỏ luồng tệp (FILE*) đã được mở.
	
    void PrintInfo(); // In ra màn hình

private:  // Các biến này lưu trữ thông tin trạng thái và dữ liệu thô được trích xuất từ file nhị phân.
    char* NAME;
    FILE* Ppefile;
    int _import_directory_count, _import_directory_size;
    int _basreloc_directory_count;

    // HEADERS
    ___IMAGE_DOS_HEADER     PEFILE_DOS_HEADER; // Lưu trữ nguyên khối dữ liệu của DOS Header (PEFILE_DOS_HEADER) và NT Headers 64-bit (PEFILE_NT_HEADERS).
    ___IMAGE_NT_HEADERS64   PEFILE_NT_HEADERS; //

    // DOS HEADER
    DWORD PEFILE_DOS_HEADER_EMAGIC;
    LONG  PEFILE_DOS_HEADER_LFANEW;

    // RICH HEADER
    RICH_HEADER_INFO PEFILE_RICH_HEADER_INFO;
    RICH_HEADER PEFILE_RICH_HEADER;

    // NT_HEADERS.Signature
    DWORD PEFILE_NT_HEADERS_SIGNATURE;

    // NT_HEADERS.FileHeader
    WORD PEFILE_NT_HEADERS_FILE_HEADER_MACHINE;
    WORD PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS;
    WORD PEFILE_NT_HEADERS_FILE_HEADER_SIZEOF_OPTIONAL_HEADER;

    // NT_HEADERS.OptionalHeader
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_MAGIC;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_CODE;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_INITIALIZED_DATA;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_UNINITIALIZED_DATA;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_ADDRESSOF_ENTRYPOINT;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_BASEOF_CODE;
    ULONGLONG PEFILE_NT_HEADERS_OPTIONAL_HEADER_IMAGEBASE;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_SECTION_ALIGNMENT;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_FILE_ALIGNMENT;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_IMAGE;
    DWORD PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_HEADERS;

//Định nghĩa 15 biến riêng biệt mang kiểu ___IMAGE_DATA_DIRECTORY thay vì dùng một mảng. Mỗi biến lưu RVA và Size cho một chức năng hệ thống cụ thể (Export, Import, TLS, Debug,...).
    ___IMAGE_DATA_DIRECTORY PEFILE_EXPORT_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_IMPORT_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_RESOURCE_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_EXCEPTION_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_SECURITY_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_BASERELOC_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_DEBUG_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_ARCHITECTURE_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_GLOBALPTR_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_TLS_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_LOAD_CONFIG_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_BOUND_IMPORT_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_IAT_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_DELAY_IMPORT_DIRECTORY;
    ___IMAGE_DATA_DIRECTORY PEFILE_COM_DESCRIPTOR_DIRECTORY;
    
// ----------------------------------
// Đây là các con trỏ (*). Kích thước của các bảng này không cố định, do đó chúng sẽ được cấp phát bộ nhớ động (ví dụ qua malloc hoặc new) trong quá trình chạy (runtime) sau khi lớp đọc được số lượng phần tử từ NT Headers.
    // SECTION HEADERS
    ___PIMAGE_SECTION_HEADER PEFILE_SECTION_HEADERS;

    // IMPORT TABLE
    ___PIMAGE_IMPORT_DESCRIPTOR PEFILE_IMPORT_TABLE;
    
    // BASE RELOCATION TABLE
    ___PIMAGE_BASE_RELOCATION PEFILE_BASERELOC_TABLE;
//-----------------------------------------------
    // FUNCTIONS
    
    // ADDRESS RESOLVERS // Các hàm thực hiện phép toán chuyển đổi địa chỉ bộ nhớ ảo tương đối (RVA) thành độ lệch tệp vật lý (RAW Offset / File Pointer). Logic này sử dụng giá trị VirtualAddress và PointerToRawData từ bảng SECTION_HEADERS để nội suy vị trí thực tế của dữ liệu trên đĩa, cho phép dùng lệnh fseek để dịch chuyển con trỏ tệp.
    int  locate(DWORD VA);
    DWORD resolve(DWORD VA, int index);

    // PARSERS : Các phương thức parsers.
    void ParseFile();
    void ParseDOSHeader();
    void ParseNTHeaders();
    void ParseSectionHeaders();
    void ParseImportDirectory();
    void ParseBaseReloc();
    void ParseRichHeader();

    // PRINT INFO : Các hàm in ra thông tin 
    void PrintFileInfo();
    void PrintDOSHeaderInfo();
    void PrintRichHeaderInfo();
    void PrintNTHeadersInfo();
    void PrintSectionHeadersInfo();
    void PrintImportTableInfo();
    void PrintBaseRelocationsInfo();
};
```
Về mặt kỹ thuật, class này thực thi 3 chức năng chính:
- Định nghĩa cấu trúc lưu trữ bộ nhớ: Khai báo các biến và con trỏ nội bộ để chứa toàn bộ dữ liệu cấu trúc (Headers, Directories, Tables) sau khi được trích xuất từ file nhị phân.
- Xử lý luồng dữ liệu thô (Parsing): Cung cấp các phương thức nội bộ (Parse...) để trực tiếp đọc các khối byte từ file trên ổ cứng (thông qua con trỏ FILE*) và ánh xạ/nạp (map) chúng vào các biến cấu trúc đã định nghĩa.
- Tính toán địa chỉ và kết xuất dữ liệu: Thực hiện thuật toán chuyển đổi địa chỉ bộ nhớ ảo tương đối (RVA) thành độ lệch tệp vật lý (Raw Offset) thông qua các hàm locate, resolve, và định dạng các dữ liệu nhị phân này thành text để xuất ra màn hình (các hàm Print...).
### Constructor
```cpp=
PE64FILE::PE64FILE(char* _NAME, FILE* _Ppefile) {
	
	NAME = _NAME;
	Ppefile = _Ppefile;

	ParseFile();

}
```
Thiết lập con trỏ tệp và các biến tên.
- `ParseFile()` gọi các hàm parser khác.
```cpp=
void PE64FILE::ParseFile() {

	// PARSE DOS HEADER
	ParseDOSHeader();

	// PARSE RICH HEADER
	ParseRichHeader();

	//PARSE NT HEADERS
	ParseNTHeaders();

	// PARSE SECTION HEADERS
	ParseSectionHeaders();

	// PARSE IMPORT DIRECTORY
	ParseImportDirectory();

	// PARSE BASE RELOCATIONS
	ParseBaseReloc();

}
```
### Resolving RVAs
```cpp=
int PE64FILE::locate(DWORD VA) {
	
	int index;
	
	for (int i = 0; i < PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS; i++) {
		if (VA >= PEFILE_SECTION_HEADERS[i].VirtualAddress
			&& VA < (PEFILE_SECTION_HEADERS[i].VirtualAddress + PEFILE_SECTION_HEADERS[i].Misc.VirtualSize)){
			index = i;
			break;
		}
	}
	return index;
}

DWORD PE64FILE::resolve(DWORD VA, int index) {

	return (VA - PEFILE_SECTION_HEADERS[index].VirtualAddress) + PEFILE_SECTION_HEADERS[index].PointerToRawData;

}
```
- Hai hàm `locate` và `resolve` thực thi thuật toán chuyển đổi RVA thành File Offset. Thao tác này là bắt buộc vì các cấu trúc thư mục dữ liệu (chẳng hạn như Data Directory) thường cung cấp địa chỉ dưới dạng RVA. Để trình phân tích đọc được dữ liệu này trực tiếp từ file trên ổ đĩa, nó cần chuyển RVA thành vị trí vật lý cụ thể.
 
`locate`:
- Đầu vào: Biến VA chứa RVA cần tra cứu.
- Logic thực thi: Hàm sử dụng vòng lặp for để duyệt qua toàn bộ các section.
- Điều kiện so sánh: Ở mỗi lần lặp, nó kiểm tra xem RVA đầu vào có nằm trong dải địa chỉ ảo của section hiện tại hay không. Dải bộ nhớ này được xác định từ địa chỉ ảo (VirtualAddress) đến giới hạn cuối là địa chỉ ảo cộng với kích thước ảo của section đó (VirtualAddress + Misc.VirtualSize).
- Đầu ra: Nếu điều kiện đúng, RVA thuộc về section đó, hàm sẽ thoát vòng lặp và trả về chỉ số (index) của section.
 
`resolve`:
- Hàm này thực hiện bước thứ hai: Tính toán độ lệch tệp (file offset).
-  Đầu vào: VA (RVA cần tính toán) và index (chỉ số của section được xác định từ hàm locate phía trên).
- Logic toán học: Hàm áp dụng công thức tiêu chuẩn:
    1. Thực hiện phép trừ RVA mục tiêu cho địa chỉ ảo của section (VA - PEFILE_SECTION_HEADERS[index].VirtualAddress). Phép tính này trả về khoảng cách (độ lệch nội bộ) từ điểm bắt đầu section đến dữ liệu mục tiêu.
    - 2.Cộng giá trị độ lệch vừa tính với con trỏ dữ liệu thô (PointerToRawData) của section đó.
- Đầu ra: Kết quả trả về là một giá trị DWORD biểu diễn vị trí vật lý tuyệt đối của dữ liệu trên file nhị phân. Giá trị này thường được chuyển thẳng vào các hàm I/O như fseek để đọc dữ liệu.
### INITPARSE()
```cpp=
int INITPARSE(FILE* PpeFile) {

	___IMAGE_DOS_HEADER TMP_DOS_HEADER;
	WORD PEFILE_TYPE;

	fseek(PpeFile, 0, SEEK_SET);
	fread(&TMP_DOS_HEADER, sizeof(___IMAGE_DOS_HEADER), 1, PpeFile);

	if (TMP_DOS_HEADER.e_magic != ___IMAGE_DOS_SIGNATURE) {
		printf("Error. Not a PE file.\n");
		return 1;
	}

	fseek(PpeFile, (TMP_DOS_HEADER.e_lfanew + sizeof(DWORD) + sizeof(___IMAGE_FILE_HEADER)), SEEK_SET);
	fread(&PEFILE_TYPE, sizeof(WORD), 1, PpeFile);

	if (PEFILE_TYPE == ___IMAGE_NT_OPTIONAL_HDR32_MAGIC) {
		return 32;
	}
	else if (PEFILE_TYPE == ___IMAGE_NT_OPTIONAL_HDR64_MAGIC) {
		return 64;
	}
	else {
		printf("Error while parsing IMAGE_OPTIONAL_HEADER.Magic. Unknown Type.\n");
		return 1;
	}

}
```
Hàm `INITPARSE` thực thi hai nhiệm vụ kỹ thuật cốt lõi: xác thực xem file đầu vào có đúng là định dạng PE hay không, và sau đó xác định kiến trúc của file là 32-bit (PE32) hay 64-bit (PE32+).
### Parsing DOS Header
**ParseDOSHeader()**
```cpp=
void PE64FILE::ParseDOSHeader() {
	
	fseek(Ppefile, 0, SEEK_SET);
	fread(&PEFILE_DOS_HEADER, sizeof(___IMAGE_DOS_HEADER), 1, Ppefile);

	PEFILE_DOS_HEADER_EMAGIC = PEFILE_DOS_HEADER.e_magic;
	PEFILE_DOS_HEADER_LFANEW = PEFILE_DOS_HEADER.e_lfanew;

}
```
- Hàm này đọc cấu trúc DOS Header từ file PE và lưu trữ các trường dữ liệu quan trọng để phục vụ cho các bước phân tích tiếp theo.(`e_magic` và `e_lfanew` )
 
**PrintDOSHeaderInfo()**
In ra 2 trường trên.
```cpp=
void PE64FILE::PrintDOSHeaderInfo() {
	
	printf(" DOS HEADER:\n");
	printf(" -----------\n\n");

	printf(" Magic: 0x%X\n", PEFILE_DOS_HEADER_EMAGIC);
	printf(" File address of new exe header: 0x%X\n", PEFILE_DOS_HEADER_LFANEW);

}
```
### Parsing Rich Header
**ParseRichHeader()**
```cpp=
void PE64FILE::ParseRichHeader() {
	
	char* dataPtr = new char[PEFILE_DOS_HEADER_LFANEW];
	fseek(Ppefile, 0, SEEK_SET);
	fread(dataPtr, PEFILE_DOS_HEADER_LFANEW, 1, Ppefile);

	int index_ = 0;

	for (int i = 0; i <= PEFILE_DOS_HEADER_LFANEW; i++) {
		if (dataPtr[i] == 0x52 && dataPtr[i + 1] == 0x69) {
			index_ = i;
			break;
		}
	}

	if (index_ == 0) {
		printf("Error while parsing Rich Header.");
		PEFILE_RICH_HEADER_INFO.entries = 0;
		return;
	}

	char key[4];
	memcpy(key, dataPtr + (index_ + 4), 4);

	int indexpointer = index_ - 4;
	int RichHeaderSize = 0;

	while (true) {
		char tmpchar[4];
		memcpy(tmpchar, dataPtr + indexpointer, 4);

		for (int i = 0; i < 4; i++) {
			tmpchar[i] = tmpchar[i] ^ key[i];
		}

		indexpointer -= 4;
		RichHeaderSize += 4;

		if (tmpchar[1] = 0x61 && tmpchar[0] == 0x44) {
			break;
		}
	}

	char* RichHeaderPtr = new char[RichHeaderSize];
	memcpy(RichHeaderPtr, dataPtr + (index_ - RichHeaderSize), RichHeaderSize);

	for (int i = 0; i < RichHeaderSize; i += 4) {

		for (int x = 0; x < 4; x++) {
			RichHeaderPtr[i + x] = RichHeaderPtr[i + x] ^ key[x];
		}

	}

	PEFILE_RICH_HEADER_INFO.size = RichHeaderSize;
	PEFILE_RICH_HEADER_INFO.ptrToBuffer = RichHeaderPtr;
	PEFILE_RICH_HEADER_INFO.entries = (RichHeaderSize - 16) / 8;

	delete[] dataPtr;

	PEFILE_RICH_HEADER.entries = new RICH_HEADER_ENTRY[PEFILE_RICH_HEADER_INFO.entries];

	for (int i = 16; i < RichHeaderSize; i += 8) {
		WORD PRODID = (uint16_t)((unsigned char)RichHeaderPtr[i + 3] << 8) | (unsigned char)RichHeaderPtr[i + 2];
		WORD BUILDID = (uint16_t)((unsigned char)RichHeaderPtr[i + 1] << 8) | (unsigned char)RichHeaderPtr[i];
		DWORD USECOUNT = (uint32_t)((unsigned char)RichHeaderPtr[i + 7] << 24) | (unsigned char)RichHeaderPtr[i + 6] << 16 | (unsigned char)RichHeaderPtr[i + 5] << 8 | (unsigned char)RichHeaderPtr[i + 4];
		PEFILE_RICH_HEADER.entries[(i / 8) - 2] = {
			PRODID,
			BUILDID,
			USECOUNT
		};

		if (i + 8 >= RichHeaderSize) {
			PEFILE_RICH_HEADER.entries[(i / 8) - 1] = { 0x0000, 0x0000, 0x00000000 };
		}

	}

	delete[] PEFILE_RICH_HEADER_INFO.ptrToBuffer;

}
```
- Nạp dữ liệu từ đầu tệp đến `e_lfanew`, duyệt tìm chuỗi byte Rich
- Trích ra mảng `RICH_HEADER_ENTRY`, chứa: prodID, buildID, useCount.
 
**PrintRichHeaderInfo()**
```cpp=
void PE64FILE::PrintRichHeaderInfo() {
	
	printf(" RICH HEADER:\n");
	printf(" ------------\n\n");

	for (int i = 0; i < PEFILE_RICH_HEADER_INFO.entries; i++) {
		printf(" 0x%X 0x%X 0x%X: %d.%d.%d\n",
			PEFILE_RICH_HEADER.entries[i].buildID,
			PEFILE_RICH_HEADER.entries[i].prodID,
			PEFILE_RICH_HEADER.entries[i].useCount,
			PEFILE_RICH_HEADER.entries[i].buildID,
			PEFILE_RICH_HEADER.entries[i].prodID,
			PEFILE_RICH_HEADER.entries[i].useCount);
	}

}
```
In ra các thông tin từ `PEFILE_RICH_HEADER`.
### Parsing NT Headers
**ParseNTHeaders()**
```cpp=
void PE64FILE::ParseNTHeaders() {
	
	fseek(Ppefile, PEFILE_DOS_HEADER.e_lfanew, SEEK_SET);
	fread(&PEFILE_NT_HEADERS, sizeof(PEFILE_NT_HEADERS), 1, Ppefile);

	PEFILE_NT_HEADERS_SIGNATURE = PEFILE_NT_HEADERS.Signature;

	PEFILE_NT_HEADERS_FILE_HEADER_MACHINE = PEFILE_NT_HEADERS.FileHeader.Machine;
	PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS = PEFILE_NT_HEADERS.FileHeader.NumberOfSections;
	PEFILE_NT_HEADERS_FILE_HEADER_SIZEOF_OPTIONAL_HEADER = PEFILE_NT_HEADERS.FileHeader.SizeOfOptionalHeader;

	PEFILE_NT_HEADERS_OPTIONAL_HEADER_MAGIC = PEFILE_NT_HEADERS.OptionalHeader.Magic;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_CODE = PEFILE_NT_HEADERS.OptionalHeader.SizeOfCode;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_INITIALIZED_DATA = PEFILE_NT_HEADERS.OptionalHeader.SizeOfInitializedData;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_UNINITIALIZED_DATA = PEFILE_NT_HEADERS.OptionalHeader.SizeOfUninitializedData;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_ADDRESSOF_ENTRYPOINT = PEFILE_NT_HEADERS.OptionalHeader.AddressOfEntryPoint;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_BASEOF_CODE = PEFILE_NT_HEADERS.OptionalHeader.BaseOfCode;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_IMAGEBASE = PEFILE_NT_HEADERS.OptionalHeader.ImageBase;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_SECTION_ALIGNMENT = PEFILE_NT_HEADERS.OptionalHeader.SectionAlignment;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_FILE_ALIGNMENT = PEFILE_NT_HEADERS.OptionalHeader.FileAlignment;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_IMAGE = PEFILE_NT_HEADERS.OptionalHeader.SizeOfImage;
	PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_HEADERS = PEFILE_NT_HEADERS.OptionalHeader.SizeOfHeaders;

	PEFILE_EXPORT_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_EXPORT];
	PEFILE_IMPORT_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_IMPORT];
	PEFILE_RESOURCE_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_RESOURCE];
	PEFILE_EXCEPTION_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_EXCEPTION];
	PEFILE_SECURITY_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_SECURITY];
	PEFILE_BASERELOC_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_BASERELOC];
	PEFILE_DEBUG_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_DEBUG];
	PEFILE_ARCHITECTURE_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_ARCHITECTURE];
	PEFILE_GLOBALPTR_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_GLOBALPTR];
	PEFILE_TLS_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_TLS];
	PEFILE_LOAD_CONFIG_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_LOAD_CONFIG];
	PEFILE_BOUND_IMPORT_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_BOUND_IMPORT];
	PEFILE_IAT_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_IAT];
	PEFILE_DELAY_IMPORT_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_DELAY_IMPORT];
	PEFILE_COM_DESCRIPTOR_DIRECTORY = PEFILE_NT_HEADERS.OptionalHeader.DataDirectory[___IMAGE_DIRECTORY_ENTRY_COM_DESCRIPTOR];

}
```
- Nạp dữ liệu: Dịch chuyển con trỏ tệp đến `e_lfanew` và nạp toàn bộ khối `IMAGE_NT_HEADERS` vào bộ nhớ.
- Trích xuất Header: Phân giải các trường dữ liệu thuộc File Header và Optional Header.
- Truy xuất Data Directory: Sử dụng các hằng số hệ thống (ví dụ: IMAGE_DIRECTORY_ENTRY_IMPORT) làm chỉ số để truy xuất mảng cấu trúc `Data Directory` nằm bên trong `Optional Header`.
**PrintNTHeadersInfo()**
```cpp=
void PE64FILE::PrintNTHeadersInfo() {
	
	printf(" NT HEADERS:\n");
	printf(" -----------\n\n");

	printf(" PE Signature: 0x%X\n", PEFILE_NT_HEADERS_SIGNATURE);

	printf("\n File Header:\n\n");
	printf("   Machine: 0x%X\n", PEFILE_NT_HEADERS_FILE_HEADER_MACHINE);
	printf("   Number of sections: 0x%X\n", PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS);
	printf("   Size of optional header: 0x%X\n", PEFILE_NT_HEADERS_FILE_HEADER_SIZEOF_OPTIONAL_HEADER);

	printf("\n Optional Header:\n\n");
	printf("   Magic: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_MAGIC);
	printf("   Size of code section: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_CODE);
	printf("   Size of initialized data: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_INITIALIZED_DATA);
	printf("   Size of uninitialized data: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_UNINITIALIZED_DATA);
	printf("   Address of entry point: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_ADDRESSOF_ENTRYPOINT);
	printf("   RVA of start of code section: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_BASEOF_CODE);
	printf("   Desired image base: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_IMAGEBASE);
	printf("   Section alignment: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_SECTION_ALIGNMENT);
	printf("   File alignment: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_FILE_ALIGNMENT);
	printf("   Size of image: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_IMAGE);
	printf("   Size of headers: 0x%X\n", PEFILE_NT_HEADERS_OPTIONAL_HEADER_SIZEOF_HEADERS);

	printf("\n Data Directories:\n");
	printf("\n   * Export Directory:\n");
	printf("       RVA: 0x%X\n", PEFILE_EXPORT_DIRECTORY.VirtualAddress);
	printf("       Size: 0x%X\n", PEFILE_EXPORT_DIRECTORY.Size);
	.
	.
	[REDACTED]
	.
	.
	printf("\n   * COM Runtime Descriptor:\n");
	printf("       RVA: 0x%X\n", PEFILE_COM_DESCRIPTOR_DIRECTORY.VirtualAddress);
	printf("       Size: 0x%X\n", PEFILE_COM_DESCRIPTOR_DIRECTORY.Size);

}
```
In ra các thông tin về  `File Header` và `Optional Header`
### Parsing Section Headers
**ParseSectionHeadersInfo()**
```cpp=
void PE64FILE::ParseSectionHeaders() {
	
	PEFILE_SECTION_HEADERS = new ___IMAGE_SECTION_HEADER[PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS];
	for (int i = 0; i < PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS; i++) {
		int offset = (PEFILE_DOS_HEADER.e_lfanew + sizeof(PEFILE_NT_HEADERS)) + (i * ___IMAGE_SIZEOF_SECTION_HEADER);
		fseek(Ppefile, offset, SEEK_SET);
		fread(&PEFILE_SECTION_HEADERS[i], ___IMAGE_SIZEOF_SECTION_HEADER, 1, Ppefile);
	}

}
```
- Trích xuất bảng Section Table (danh sách các cấu trúc Section Header) từ file PE.(.text, .data,...)
 
**PrintSectionHeadersInfo()**
```cpp=
void PE64FILE::PrintSectionHeadersInfo() {
	
	printf(" SECTION HEADERS:\n");
	printf(" ----------------\n\n");

	for (int i = 0; i < PEFILE_NT_HEADERS_FILE_HEADER_NUMBER0F_SECTIONS; i++) {
		printf("   * %.8s:\n", PEFILE_SECTION_HEADERS[i].Name);
		printf("        VirtualAddress: 0x%X\n", PEFILE_SECTION_HEADERS[i].VirtualAddress);
		printf("        VirtualSize: 0x%X\n", PEFILE_SECTION_HEADERS[i].Misc.VirtualSize);
		printf("        PointerToRawData: 0x%X\n", PEFILE_SECTION_HEADERS[i].PointerToRawData);
		printf("        SizeOfRawData: 0x%X\n", PEFILE_SECTION_HEADERS[i].SizeOfRawData);
		printf("        Characteristics: 0x%X\n\n", PEFILE_SECTION_HEADERS[i].Characteristics);
	}

}
```
In các thông tin `Section Table `
### Parsing Imports
```cpp=
void PE64FILE::ParseImportDirectory() {
	
	DWORD _import_directory_address = resolve(PEFILE_IMPORT_DIRECTORY.VirtualAddress, locate(PEFILE_IMPORT_DIRECTORY.VirtualAddress));
	_import_directory_count = 0;

	while (true) {
		___IMAGE_IMPORT_DESCRIPTOR tmp;
		int offset = (_import_directory_count * sizeof(___IMAGE_IMPORT_DESCRIPTOR)) + _import_directory_address;
		fseek(Ppefile, offset, SEEK_SET);
		fread(&tmp, sizeof(___IMAGE_IMPORT_DESCRIPTOR), 1, Ppefile);

		if (tmp.Name == 0x00000000 && tmp.FirstThunk == 0x00000000) {
			_import_directory_count -= 1;
			_import_directory_size = _import_directory_count * sizeof(___IMAGE_IMPORT_DESCRIPTOR);
			break;
		}

		_import_directory_count++;
	}

	PEFILE_IMPORT_TABLE = new ___IMAGE_IMPORT_DESCRIPTOR[_import_directory_count];

	for (int i = 0; i < _import_directory_count; i++) {
		int offset = (i * sizeof(___IMAGE_IMPORT_DESCRIPTOR)) + _import_directory_address;
		fseek(Ppefile, offset, SEEK_SET);
		fread(&PEFILE_IMPORT_TABLE[i], sizeof(___IMAGE_IMPORT_DESCRIPTOR), 1, Ppefile);
	}

}
```
- Sử dụng các hàm `locate` và `resolve` để tính toán chuyển đổi địa chỉ ảo tương đối (RVA) của Import Directory thành độ lệch tệp vật lý (File Offset).
- Lượt 1 - Đo lường kích thước: Chạy vòng lặp while để đọc tuần tự từng cấu trúc `___IMAGE_IMPORT_DESCRIPTOR` (20 byte) trên đĩa. Vòng lặp đếm số lượng DLL được import và chỉ dừng lại khi gặp một cấu trúc null (cấu trúc kết thúc mảng, đặc trưng bởi Name == 0 và FirstThunk == 0), qua đó xác định biến `_import_directory_count`.
- Cấp phát bộ nhớ: Cấp phát động (new) mảng `PEFILE_IMPORT_TABLE` với số lượng phần tử chính xác vừa đếm được.
- Lượt 2 - Nạp dữ liệu: Chạy vòng lặp for để dịch chuyển con trỏ tệp (`fseek`) và nạp (`fread`) trực tiếp dữ liệu của từng cấu trúc `___IMAGE_IMPORT_DESCRIPTOR` vào mảng vừa cấp phát.
 
**PrintImportTableInfo()**
```cpp=
void PE64FILE::PrintImportTableInfo() {
	
	printf(" IMPORT TABLE:\n");
	printf(" ----------------\n\n");

	for (int i = 0; i < _import_directory_count; i++) {
		DWORD NameAddr = resolve(PEFILE_IMPORT_TABLE[i].Name, locate(PEFILE_IMPORT_TABLE[i].Name));
		int NameSize = 0;

		while (true) {
			char tmp;
			fseek(Ppefile, (NameAddr + NameSize), SEEK_SET);
			fread(&tmp, sizeof(char), 1, Ppefile);

			if (tmp == 0x00) {
				break;
			}

			NameSize++;
		}

		char* Name = new char[NameSize + 2];
		fseek(Ppefile, NameAddr, SEEK_SET);
		fread(Name, (NameSize * sizeof(char)) + 1, 1, Ppefile);
		printf("   * %s:\n", Name);
		delete[] Name;

		printf("       ILT RVA: 0x%X\n", PEFILE_IMPORT_TABLE[i].DUMMYUNIONNAME.OriginalFirstThunk);
		printf("       IAT RVA: 0x%X\n", PEFILE_IMPORT_TABLE[i].FirstThunk);

		if (PEFILE_IMPORT_TABLE[i].TimeDateStamp == 0) {
			printf("       Bound: FALSE\n");
		}
		else if (PEFILE_IMPORT_TABLE[i].TimeDateStamp == -1) {
			printf("       Bound: TRUE\n");
		}

		printf("\n");

		DWORD ILTAddr = resolve(PEFILE_IMPORT_TABLE[i].DUMMYUNIONNAME.OriginalFirstThunk, locate(PEFILE_IMPORT_TABLE[i].DUMMYUNIONNAME.OriginalFirstThunk));
		int entrycounter = 0;

		while (true) {

			ILT_ENTRY_64 entry;

			fseek(Ppefile, (ILTAddr + (entrycounter * sizeof(QWORD))), SEEK_SET);
			fread(&entry, sizeof(ILT_ENTRY_64), 1, Ppefile);

			BYTE flag = entry.ORDINAL_NAME_FLAG;
			DWORD HintRVA = 0x0;
			WORD ordinal = 0x0;

			if (flag == 0x0) {
				HintRVA = entry.FIELD_2.HINT_NAME_TABE;
			}
			else if (flag == 0x01) {
				ordinal = entry.FIELD_2.ORDINAL;
			}

			if (flag == 0x0 && HintRVA == 0x0 && ordinal == 0x0) {
				break;
			}

			printf("\n       Entry:\n");

			if (flag == 0x0) {
				___IMAGE_IMPORT_BY_NAME hint;

				DWORD HintAddr = resolve(HintRVA, locate(HintRVA));
				fseek(Ppefile, HintAddr, SEEK_SET);
				fread(&hint, sizeof(___IMAGE_IMPORT_BY_NAME), 1, Ppefile);
				printf("         Name: %s\n", hint.Name);
				printf("         Hint RVA: 0x%X\n", HintRVA);
				printf("         Hint: 0x%X\n", hint.Hint);
			}
			else if (flag == 1) {
				printf("         Ordinal: 0x%X\n", ordinal);
			}

			entrycounter++;
		}

		printf("\n   ----------------------\n\n");

	}

}
```
- hàm `PrintImportTableInfo()`, chịu trách nhiệm phân tích sâu và xuất thông tin chi tiết về các hàm được import từ DLL.
- Duyệt danh sách DLL: Vòng lặp duyệt qua từng cấu trúc descriptor của bảng Import. Tại mỗi phần tử, hàm phân giải độ lệch tệp (file offset) để lấy tên DLL, đồng thời trích xuất các giá trị RVA của ILT (Import Lookup Table), IAT (Import Address Table) và trạng thái bound.
- Duyệt danh sách hàm: Hệ thống tiếp tục phân giải độ lệch tệp của bảng ILT và duyệt qua từng phần tử (entry) của bảng này.
- Phân rã phần tử ILT: Hàm kiểm tra cờ (flag) Ordinal/Name để xác định phương thức import:
- Nếu cờ bật (set): Hàm được import bằng số thứ tự. Trình phân tích sẽ trích xuất và in ra giá trị Ordinal.
- Nếu cờ tắt: Hàm được import bằng tên. Trình phân tích tính toán địa chỉ để đọc tên hàm, giá trị Hint và Hint RVA, sau đó in ra kết quả.
### Parsing Base Relocations
**ParseBaseReloc()**
```cpp=
void PE64FILE::ParseBaseReloc() {
	
	DWORD _basereloc_directory_address = resolve(PEFILE_BASERELOC_DIRECTORY.VirtualAddress, locate(PEFILE_BASERELOC_DIRECTORY.VirtualAddress));
	_basreloc_directory_count = 0;
	int _basereloc_size_counter = 0;

	while (true) {
		___IMAGE_BASE_RELOCATION tmp;

		int offset = (_basereloc_size_counter + _basereloc_directory_address);

		fseek(Ppefile, offset, SEEK_SET);
		fread(&tmp, sizeof(___IMAGE_BASE_RELOCATION), 1, Ppefile);

		if (tmp.VirtualAddress == 0x00000000 &&
			tmp.SizeOfBlock == 0x00000000) {
			break;
		}

		_basreloc_directory_count++;
		_basereloc_size_counter += tmp.SizeOfBlock;
	}

	PEFILE_BASERELOC_TABLE = new ___IMAGE_BASE_RELOCATION[_basreloc_directory_count];

	_basereloc_size_counter = 0;

	for (int i = 0; i < _basreloc_directory_count; i++) {
		int offset = _basereloc_directory_address + _basereloc_size_counter;
		fseek(Ppefile, offset, SEEK_SET);
		fread(&PEFILE_BASERELOC_TABLE[i], sizeof(___IMAGE_BASE_RELOCATION), 1, Ppefile);
		_basereloc_size_counter += PEFILE_BASERELOC_TABLE[i].SizeOfBlock;
	}

}
```
- Phân giải địa chỉ: Trình phân tích tính toán độ lệch tệp (file offset) của thư mục Base Relocation.
- Duyệt khối dữ liệu: Chạy vòng lặp duyệt qua từng khối (block) tái định vị cho đến khi gặp một khối rỗng (zeroed out). Dữ liệu từng khối được phân tích và lưu vào mảng PEFILE_BASERELOC_TABLE dưới dạng cấu trúc IMAGE_BASE_RELOCATION.
- Tính toán Offset động: Khác với bảng Import, các khối Relocation không có kích thước cố định. Do đó, thuật toán phải duy trì một biến đếm kích thước (size counter) bằng cách cộng dồn giá trị trường SizeOfBlock ở mỗi vòng lặp. Việc này là bắt buộc để tính toán chính xác độ lệch (offset) trỏ tới khối tái định vị tiếp theo.
 
**PrintBaseRelocationInfo()Permalink**
```cpp=
void PE64FILE::PrintBaseRelocationsInfo() {
	
	printf(" BASE RELOCATIONS TABLE:\n");
	printf(" -----------------------\n");

	int szCounter = sizeof(___IMAGE_BASE_RELOCATION);

	for (int i = 0; i < _basreloc_directory_count; i++) {

		DWORD PAGERVA, BLOCKSIZE, BASE_RELOC_ADDR;
		int ENTRIES;

		BASE_RELOC_ADDR = resolve(PEFILE_BASERELOC_DIRECTORY.VirtualAddress, locate(PEFILE_BASERELOC_DIRECTORY.VirtualAddress));
		PAGERVA = PEFILE_BASERELOC_TABLE[i].VirtualAddress;
		BLOCKSIZE = PEFILE_BASERELOC_TABLE[i].SizeOfBlock;
		ENTRIES = (BLOCKSIZE - sizeof(___IMAGE_BASE_RELOCATION)) / sizeof(WORD);

		printf("\n   Block 0x%X: \n", i);
		printf("     Page RVA: 0x%X\n", PAGERVA);
		printf("     Block size: 0x%X\n", BLOCKSIZE);
		printf("     Number of entries: 0x%X\n", ENTRIES);
		printf("\n     Entries:\n");

		for (int i = 0; i < ENTRIES; i++) {

			BASE_RELOC_ENTRY entry;

			int offset = (BASE_RELOC_ADDR + szCounter + (i * sizeof(WORD)));

			fseek(Ppefile, offset, SEEK_SET);
			fread(&entry, sizeof(WORD), 1, Ppefile);

			printf("\n       * Value: 0x%X\n", entry);
			printf("         Relocation Type: 0x%X\n", entry.TYPE);
			printf("         Offset: 0x%X\n", entry.OFFSET);

		}
		printf("\n   ----------------------\n\n");
		szCounter += BLOCKSIZE;
	}

}
```
- có nhiệm vụ định dạng và in thông tin chi tiết của bảng Base Relocation ra màn hình.

## Chương trình hoàn chỉnh
![image](https://hackmd.io/_uploads/BywF3k0dWe.png)
- Compile bằng `x64 native Tools Command Prompt for VS`, đến thư mục cần làm chạy `cl /EHsc PE32FILE.cpp PE64FILE.cpp PEFILE.cpp PE-Parser.cpp /Fe:peparser.exe`
Chạy thử với `notepad.exe` 64 bit.
Do output quá dài nên em để tạm ở link sau:
[Output](https://hackmd.io/@xD0M4XJFRFGX6Xi7upqMOA/rkLnR11YZg)
Kiểm tra bằng  PE-bear.
![image](https://hackmd.io/_uploads/B1atl-yFbe.png)
![image](https://hackmd.io/_uploads/SJ45xWkFWg.png)
![image](https://hackmd.io/_uploads/Skiql-yY-l.png)
![image](https://hackmd.io/_uploads/rkrjebyFWe.png)
![image](https://hackmd.io/_uploads/SybhlWJt-l.png)
![image](https://hackmd.io/_uploads/SkNTi-JFZe.png)
![image](https://hackmd.io/_uploads/HkG0j-JYbl.png)

Vậy là Pe-parser hoạt động thành công.