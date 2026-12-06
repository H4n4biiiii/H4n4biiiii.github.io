# CTFlearn


## 1.Reykjavik


![image](https://hackmd.io/_uploads/HyrFCADBZl.png)
- 1 bài check flag
- Mở ida lên xem mã giả như nào :
```python=
int __fastcall main(int argc, const char **argv, const char **envp)
{
  const char *v3; // rbp
  int v4; // r12d
  _QWORD v6[3]; // [rsp+0h] [rbp-38h] BYREF
  char v7; // [rsp+18h] [rbp-20h]
  char v8; // [rsp+19h] [rbp-1Fh]
  char v9; // [rsp+1Ah] [rbp-1Eh]
  char v10; // [rsp+1Bh] [rbp-1Dh]

  if ( argc == 1 )
  {
    v4 = 1;
    puts("Usage: Reykjavik CTFlearn{flag}");
  }
  else
  {
    v3 = argv[1];
    __printf_chk(1, "Welcome to the CTFlearn Reversing Challenge Reykjavik v2: %s\n", v3);
    puts("Compile Options: ${CMAKE_CXX_FLAGS} -O0 -fno-stack-protector -mno-sse\n");
    if ( !strcmp(v3, "CTFlearn{Is_This_A_False_Flag?}") )
    {
      v4 = 2;
      __printf_chk(1, "You found the false flag Dude!:'%s'\n\n", "CTFlearn{Is_This_A_False_Flag?}");
    }
    else
    {
      v10 = 0;
      v6[0] = data ^ 0xABABABABABABABABLL;
      v6[2] = qword_4020 ^ 0xABABABABABABABABLL;
      v6[1] = qword_4018 ^ 0xABABABABABABABABLL;
      v7 = byte_4028 ^ 0xAB;
      v8 = byte_4029 ^ 0xAB;
      v9 = byte_402A ^ 0xAB;
      v4 = strcmp((const char *)v6, v3);
      if ( v4 )
      {
        v4 = 4;
        __printf_chk(1, "Sorry Dude, '%s' is not the flag :-(\n\n", v3);
      }
      else
      {
        __printf_chk(1, "Congratulations, you found the flag!!: '%s'\n\n", (const char *)v6);
      }
    }
  }
  return v4;
}
```
- Ở đây ta có thể viết script để giải được flag, nhưng trích xuất giá trị sẽ nhanh hơn.
- Nhận thấy các flag được lưu tại thanh ghi eax, em dùng sẽ đặt breakpoint đặt tại `test eax, eax` 
![image](https://hackmd.io/_uploads/SJKx-e_BZl.png)

- Do chương trình không xét độ dài chuỗi nên em để parameters là :a 
- Chạy chương trình , ta có được flag sau : `CTFlearn{Eye_L0ve_Iceland_}`
![image](https://hackmd.io/_uploads/r12OZx_SWe.png)

# 2. Riyadh
![image](https://hackmd.io/_uploads/ryaZEx_rZg.png)
- 1 bài check flag 
```python=
int __fastcall main(int argc, const char **argv, const char **envp)
{
  int v3; // r12d
  const char *v4; // r13
  __int64 v5; // rbp
  __int64 i; // rax
  __int64 v7; // rdx

  v3 = argc;
  memset(buffer, 0, sizeof(buffer));
  Msg1(buffer);
  puts(buffer);
  puts("Compile Options: ${CMAKE_CXX_FLAGS} -O0 -fno-stack-protector -mno-sse");
  if ( argc == 1 )
  {
    Msg2(buffer);
    puts(buffer);
  }
  else
  {
    CTFLearnHiddenFlag();
    v4 = argv[1];
    Msg3(buffer);
    if ( !strcmp(buffer, v4) )
    {
      v3 = 2;
      Msg4(buffer);
      puts(buffer);
    }
    else if ( strlen(v4) == 30 )
    {
      v3 = 0;
      v5 = operator new[](0x100u);
      Msg5((char *)v5);
      for ( i = 0; i != 30; ++i )
      {
        v7 = *(_BYTE *)(v5 + i) != v4[i];
        v3 += v7;
      }
      *(_QWORD *)v5 = 0;
      *(_QWORD *)(v5 + 248) = 0;
      memset(
        (void *)((v5 + 8) & 0xFFFFFFFFFFFFFFF8LL),
        0,
        8LL * (((unsigned int)v5 - (((_DWORD)v5 + 8) & 0xFFFFFFF8) + 256) >> 3));
      operator delete[]((void *)v5);
      if ( v3 )
      {
        Msg6(buffer);
        v3 = 4;
        puts(buffer);
      }
      else
      {
        Msg7(buffer);
        __printf_chk(1, "\n%s %s\n\n", buffer, v4);
        if ( (unsigned __int8)EnthalpyBasis(v4) )
        {
          puts("All Done!");
        }
        else
        {
          v3 = 5;
          Msg6(buffer);
          puts(buffer);
        }
      }
    }
    else
    {
      v3 = 3;
      Msg6(buffer);
      puts(buffer);
    }
  }
  return v3;
}
```
- Chương trình cần nhập 1 tham số agrc để có thể chạy.
- Thấy chương trình khá rắc rối để phân tích tĩnh, em lại dùng cách debug.
- Chạy đến đây thì xuất hiện flag: CTFlearn{Reversing_Is_Easy}
- ![image](https://hackmd.io/_uploads/SyXKOeuH-g.png)

- Tuy nhiên đây là flag giả
![image](https://hackmd.io/_uploads/SJU6dxdrbx.png)
- Tiếp tục debug và sửa cờ ZF
Đến đây ta có flag khác: `CTFlearn{Masmak_Fortress_1865}`
![image](https://hackmd.io/_uploads/BJqrFgdHZx.png)

 ![image](https://hackmd.io/_uploads/BJ-_Fx_r-x.png)

- Vậy là flag đúng.

# 3.Rangoon
- 1 bài check flag ![image](https://hackmd.io/_uploads/B1Q0FxdH-x.png)
- Mở ida f5, ta có mả giả như sau
```python=int __fastcall main(int argc, const char **argv, const char **envp)
{
  int v3; // r13d
  const char *v4; // r14
  size_t v5; // rax
  __int64 v6; // r15
  __int64 v7; // rdx
  _BOOL4 v8; // r13d
  char *v9; // rdi
  __int64 v10; // r12
  __int64 v11; // rax
  __int64 v12; // rax
  __int64 v13; // rax
  __int64 v14; // rax
  __int64 v15; // rax
  clock_t v16; // rax
  clock_t v18; // [rsp+8h] [rbp-40h]

  v3 = argc;
  v18 = clock();
  FillInStrings();
  memset(buffer, 0, 0x100u);
  __printf_chk(1, "%s\n\n", WelcomeMsg);
  puts("Compile Options: ${CMAKE_CXX_FLAGS} -O0 -fno-stack-protector -mno-sse");
  if ( argc == 1 )
  {
    __printf_chk(1, "%s\n\n", UsageMsg);
  }
  else
  {
    v4 = argv[1];
    if ( !memcmp(v4, "CTFlearn{", 9u) )
    {
      v5 = strlen(v4);
      v6 = 3 * (unsigned int)(v5 == 28) + 9;
      if ( v4[v5 - 1] == 125 )
      {
        v7 = (unsigned int)(v4[17] == 95) + 2;
        v8 = v4[22] == 95;
        v9 = &buffer[strlen(buffer)];
        *(_QWORD *)v9 = 0x6E7261656C465443LL;
        v10 = strings;
        v9 += 9;
        *(_WORD *)(v9 - 1) = 123;
        v11 = __stpcpy_chk(v9, *(_QWORD *)(v10 + 8 * v7), (char *)&strings - v9);
        v12 = __memcpy_chk(v11, "_", 2, (char *)&strings - v11);
        v13 = __stpcpy_chk(v12 + 1, *(_QWORD *)(v10 + 8LL * (unsigned int)(5 * v8 + 3)), (char *)&unk_41DF - v12);
        v14 = __memcpy_chk(v13, "_", 2, (char *)&strings - v13);
        v15 = __stpcpy_chk(v14 + 1, *(_QWORD *)(v10 + 8 * v6), (char *)&unk_41DF - v14);
        if ( __memcpy_chk(v15, "}", 2, (char *)&strings - v15) + 1LL - (_QWORD)buffer == 28 )
        {
          v3 = strcmp(v4, buffer);
          if ( v3 )
          {
            v3 = 5;
            __printf_chk(1, "%s\n\n", WrongFlagMsg);
          }
          else
          {
            __printf_chk(1, "%s %s\n\n", CongratsMsg, v4);
            v16 = clock();
            __printf_chk(1, "Elapsed time in clock ticks: %ld\n", v16 - v18);
            __printf_chk(1, "%s\n\n", AllDoneMsg);
          }
        }
        else
        {
          v3 = 3;
          __printf_chk(1, "%s\n\n", WrongFlagMsg);
        }
      }
      else
      {
        v3 = 4;
        __printf_chk(1, "%s\n\n", WrongFlagMsg);
      }
    }
    else
    {
      v3 = 2;
      __printf_chk(1, "%s\n\n", WrongFlagMsg);
    }
  }
  return v3;
}
```
Thử debug như 2 bài trên thì ta có 1 flag giả `CTFlearn{Prince_Princess_Thaketa}` , em đành phân tích kĩ đoạn code trên.
Nhìn vào đoạn sau ta thấy flag có độ dài 28, với đoạn đầu là `CTFlearn{` với vị trí thứ 17 và 22 là `_` , vị trí cuối là `}`
```python=
v5 = strlen(input);
      v6 = 3 * (unsigned int)(v5 == 28) + 9;
      if ( input[v5 - 1] == '}' )
      {
        v7 = (unsigned int)(input[17] == '_') + 2;
        v8 = input[22] == '_'
```
Flag sẽ có định dạng sau : CTFlearn{aaaaaa_aaaa_aaaa}
- Với định dạng flag trên ta tính được v7 = 3;  v8 = 1 
- Ta có:
```python=
v10 = strings 
```
Hàm `strings`
```python=
_QWORD *__fastcall FillInStrings()
{
  _QWORD *result; // rax

  result = (_QWORD *)operator new[](0x80u);
  strings = (__int64)result;
  *result = s0;
  result[1] = s1;
  result[2] = s2;
  result[3] = s3;
  result[4] = s4;
  result[5] = s5;
  result[6] = s6;
  result[7] = s7;
  result[8] = s8;
  result[9] = s9;
  result[10] = s10;
  result[11] = s11;
  result[12] = s12;
  result[13] = s13;
  result[14] = s14;
  result[15] = s15;
  return result;
}
```
như vậy v10 là 1 con trỏ trỏ đến hàm strings
Ta có :
```python=
 v11 = __stpcpy_chk(v9, *(_QWORD *)(v10 + 8 * v7), (char *)&strings - v9);
```
vậy nên `v10[v7] = v10[3] = s[3] = Princess `

Tiếp tục ta được `v10[8] = s[8] = Maha`
```python=
*(_QWORD *)(v10 + 8LL * (unsigned int)(5 * v8 + 3))
```
- trong danh sách chữ còn mỗi Devi là có 4 chữ ![image](https://hackmd.io/_uploads/SkQUrmFr-x.png)
-  Suy ra ta có flag sau `CTFlearn{Princess_Maha_Devi}`
-  ![image](https://hackmd.io/_uploads/BJBsBQKBbl.png)

# 4.Ramada

- Tương tự 3 bài trên ta có 
```python=
int __fastcall main(int argc, const char **argv, const char **envp)
{
  __pid_t v3; // r13d
  __pid_t v4; // r12d
  const char *input; // rbp
  bool v6; // zf
  int v7; // r12d
  size_t v8; // rax
  __int64 v9; // rcx
  char *v10; // rdi
  char v12[104]; // [rsp+0h] [rbp-68h] BYREF

  puts("Welcome to the CTFLearn Ramada Reversing Challenge!");
  v3 = getpid();
  v4 = getppid();
  __printf_chk(1, "\tpid : %10d 0x%08x\n", v3, v3);
  __printf_chk(1, "\tppid: %10d 0x%08x\n", v4, v4);
  if ( argc == 1 )
  {
    v7 = 1;
    puts("Usage: Ramada CTFlearn{kernel}");
  }
  else
  {
    input = argv[1];
    v6 = memcmp("CTFlearn{", input, 9u) == 0;
    v7 = !v6;
    if ( v6 )
    {
      v8 = strlen(input);
      if ( input[v8 - 1] == 125 )
      {
        if ( v8 == 31 )
        {
          InitData();
          v9 = 16;
          v10 = v12;
          while ( v9 )
          {
            *(_DWORD *)v10 = v7;
            v10 += 4;
            --v9;
          }
          strncpy(v12, input + 9, 0x15u);
          __printf_chk(1, "Your Flag Kernel: %s\n", v12);
          if ( !(unsigned int)CheckFlag(v12) )
            __printf_chk(1, "Woot Woot! You found the flag! %s\n", input);
          puts("All Done Ramada!");
        }
        else
        {
          v7 = 4;
          puts("Your flag is the wrong length dude!");
        }
      }
      else
      {
        v7 = 3;
        puts("Error: Your flag must end with '}'");
      }
    }
    else
    {
      v7 = 2;
      puts("Error: Your flag must start with CTFlearn{");
    }
  }
  return v7;
}
```
Có hàm CheckFlag đáng ngờ, ta xem thử: 
```python=
__int64 __fastcall CheckFlag(const char *a1)
{
  __int64 i; // rax

  for ( i = 0; i != 21; ++i )
  {
    if ( *((_DWORD *)&data + i) != a1[i] * a1[i] * a1[i] )
    {
      puts("No flag for you!");
      return 4;
    }
  }
  return 0;
}
```
Ta thấy chương trình lấy 4 bytes`(*((_DWORD *))` từ mảng data 
- Như vậy chương trình lấy input của ta mũ 3 lên rồi so sánh với mỗi 4 bytes của mảng data, giờ ta trích xuất dữ liệu từ data thôi.
```python=
void __fastcall InitData()
{
  dword_4090 = 1520875;
  data = (__int128)_mm_load_si128((const __m128i *)&xmmword_2170);
  xmmword_4050 = (__int128)_mm_load_si128((const __m128i *)&xmmword_2180);
  xmmword_4060 = (__int128)_mm_load_si128((const __m128i *)&xmmword_2190);
  xmmword_4070 = (__int128)_mm_load_si128((const __m128i *)&xmmword_21A0);
  xmmword_4080 = (__int128)_mm_load_si128((const __m128i *)&xmmword_21B0);
}
```
![image](https://hackmd.io/_uploads/BykG9NKHZx.png)
Ta trích xuất tay được mảng đích như sau :
```python=
ata = [0x00013693,     0x0006b2c0,     0x0011a9f9,     0x00157000,
0x0001cb91,     0x001bb528,     0x001bb528,     0x000ded21,
0x00144f38,     0x000fb89d      ,0x00169b48,    0x000d151f,
0x0008b98b,     0x0017d140,     0x000ded21,     0x001338c0,
0x001338c0,     0x0011a9f9,     0x0001b000      ,0x00144f38,
0x001734eb]
```
Dựa vào logic hàm CheckFlag ta có script python sau:
```python=
data = [0x00013693,     0x0006b2c0,     0x0011a9f9,     0x00157000,
0x0001cb91,     0x001bb528,     0x001bb528,     0x000ded21,
0x00144f38,     0x000fb89d      ,0x00169b48,    0x000d151f,
0x0008b98b,     0x0017d140,     0x000ded21,     0x001338c0,
0x001338c0,     0x0011a9f9,     0x0001b000      ,0x00144f38,
0x001734eb]

flag = ""
for i in data:
    flag += chr(int(round(pow(i, 1/3))))

print(flag)
# flag = CTFlearn{+Lip1zzaner_Stalli0ns}
```


# 5.Raspberry

- Chương trình yêu cầu ta nhập flag có 19 kí tự, mỗi kí tự được qua xử lí bởi các hàm khác nhau. Vì 9 kí tự đầu là `CTFlearn{` và kí tự cuối là `}` nên ta chỉ việc xử lí 9 hàm còn lại
- Hàm 10:
```py
_TenthLetter:
.text:00000000004011D6                 inc     rcx
.text:00000000004011D9                 xor     rax, rax
.text:00000000004011DC                 xor     rbx, rbx
.text:00000000004011DF                 mov     al, [r8+9]
.text:00000000004011E3                 cmp     al, 0
.text:00000000004011E5                 jz      _TooShort
.text:00000000004011EB                 cmp     al, 2Bh ; '+'
.text:00000000004011ED                 mov     bl, [r8+9]
.text:00000000004011F1                 jnz     _BadChar
.text:00000000004011F7                 call    _PrintChar
```




- Hàm thứ 11:
```python=_EleventhLetter:
.text:00000000004011FC                 inc     rcx
.text:00000000004011FF                 xor     rax, rax
.text:0000000000401202                 xor     rbx, rbx
.text:0000000000401205                 mov     al, [r8+0Ah]
.text:0000000000401209                 cmp     al, 0
.text:000000000040120B                 jz      _TooShort
.text:0000000000401211                 xor     al, 0CBh
.text:0000000000401213                 cmp     al, 8Dh
.text:0000000000401215                 mov     bl, [r8+0Ah]
.text:0000000000401219                 jnz     _BadChar
.text:000000000040121F                 call    _PrintChar

 # ta tính được 0CBh XOR 8Dh = 'F'
```
Hàm thứ 12
```python=inc     rcx
.text:0000000000401227                 xor     rax, rax
.text:000000000040122A                 xor     rbx, rbx
.text:000000000040122D                 mov     al, [r8+0Bh]
.text:0000000000401231                 cmp     al, 0
.text:0000000000401233                 jz      _TooShort
.text:0000000000401239                 mov     bl, [r8+0Bh]
.text:000000000040123D                 add     rax, 22h ; '"'
.text:0000000000401241                 cmp     rax, 94h
.text:0000000000401247                 jnz     _BadChar
.text:000000000040124D                 call    _PrintChar

# ta có 94h - 22h = 'r'
```
Hàm 13
```p
_ThirteenthLetter:
.text:0000000000401252                 inc     rcx
.text:0000000000401255                 xor     rax, rax
.text:0000000000401258                 xor     rbx, rbx
.text:000000000040125B                 mov     al, [r8+0Ch]
.text:000000000040125F                 cmp     al, 0
.text:0000000000401261                 jz      _TooShort
.text:0000000000401267                 mov     bl, [r8+0Ch]
.text:000000000040126B                 sub     rax, 22h ; '"'
.text:000000000040126F                 cmp     rax, 53h ; 'S'
.text:0000000000401273                 jnz     _BadChar
.text:0000000000401279                 call    _PrintChar

# ta có 53h + 22h = 'u'
```
Hàm 14
```p
                                       inc     rcx
.text:0000000000401281                 xor     rax, rax
.text:0000000000401284                 xor     rbx, rbx
.text:0000000000401287                 mov     al, [r8+0Dh]
.text:000000000040128B                 cmp     al, 0
.text:000000000040128D                 jz      _TooShort
.text:0000000000401293                 mov     ebx, 15h
.text:0000000000401298                 mul     rbx   ; nhân
.text:000000000040129B                 cmp     rax, 89Dh
.text:00000000004012A1                 mov     bl, [r8+0Dh]
.text:00000000004012A5                 jnz     _BadChar
.text:00000000004012AB                 call    _PrintChar

# Ta có  0x89Dh / 15h = 'i'   
```
Hàm 15
```py
_FifthteenthLetter:
.text:00000000004012B0                 inc     rcx
.text:00000000004012B3                 xor     rax, rax
.text:00000000004012B6                 xor     rbx, rbx
.text:00000000004012B9                 xor     rdx, rdx
.text:00000000004012BC                 mov     al, [r8+0Eh]
.text:00000000004012C0                 cmp     al, 0
.text:00000000004012C2                 jz      _TooShort
.text:00000000004012C8                 mov     ebx, 15h  ; số được chia
.text:00000000004012CD                 div     rbx
.text:00000000004012D0                 cmp     rax, 5      ; phần chia hết 
.text:00000000004012D4                 mov     bl, [r8+0Eh]
.text:00000000004012D8                 jnz     _BadChar
.text:00000000004012DE                 cmp     rdx, 0Bh    ; Phần dư
.text:00000000004012E2                 jnz     _BadChar
.text:00000000004012E8                 call    _PrintChar

# Ta có lệnh div sẽ tách kết quả ra thành 2 phần 
Phần dư : RDX
Phần chia hết : RAX
=> ta có input = 15h * 5 + 0Bh = 't'
```
Hàm 16
```pyth
_SixteenthLetter:
.text:00000000004012ED                 inc     rcx
.text:00000000004012F0                 xor     rax, rax
.text:00000000004012F3                 xor     rbx, rbx
.text:00000000004012F6                 xor     rdx, rdx
.text:00000000004012F9                 mov     al, [r8+0Fh]
.text:00000000004012FD                 cmp     al, 0
.text:00000000004012FF                 jz      _TooShort
.text:0000000000401305                 mov     bl, [r8+0Fh]
.text:0000000000401309                 shl     rax, 1    ; dịch trái 1 bit
.text:000000000040130C                 cmp     rax, 62h ; 'b'
.text:0000000000401310                 jnz     _BadChar
.text:0000000000401316                 call    _PrintChar


# Ta dịch phải 1 bit   0x62 >> 1 = '1'
```
Hàm 17
```pyth
_SeventeenthLetter:
.text:000000000040131B                 inc     rcx
.text:000000000040131E                 xor     rax, rax
.text:0000000000401321                 xor     rbx, rbx
.text:0000000000401324                 xor     rdx, rdx
.text:0000000000401327                 mov     bl, [r8+10h]
.text:000000000040132B                 cmp     bl, 0
.text:000000000040132E                 jz      _TooShort
.text:0000000000401334                 cmp     bl, 32h ; '2'
.text:0000000000401337                 jnz     _BadChar
.text:000000000040133D                 call    _PrintChar

#  2
```
Hàm 18
```pyth
.text:0000000000401342 _EighteenthLetter:
.text:0000000000401342                 inc     rcx
.text:0000000000401345                 xor     rax, rax
.text:0000000000401348                 xor     rbx, rbx
.text:000000000040134B                 xor     rdx, rdx
.text:000000000040134E                 mov     al, [r8+11h]
.text:0000000000401352                 cmp     al, 0
.text:0000000000401354                 jz      _TooShort
.text:000000000040135A                 mov     bl, [r8+11h]
.text:000000000040135E                 shl     rax, 4
.text:0000000000401362                 cmp     rax, 330h
.text:0000000000401368                 jnz     _BadChar
.text:000000000040136E                 call    _PrintChar

# dịch phải 4 bit : 330h >> 4 = '3'
```
- Đến đây ta biết được rằng kí tự thứ 19 là '}'
-  Ghép lại và ta được flag : `CTFlearn{+Fruit123}` 

# 6.Recklinghausen

- Load vào ida ta thấy hàm CheckMsg
 ```python=
 __int64 __fastcall CheckMsg(const char *a1)
{
  size_t v1; // r8
  __int64 result; // rax
  __int64 v3; // rax

  v1 = strlen(a1);
  result = 0;
  if ( (unsigned __int8)msg5 == v1 )
  {
    if ( msg5 )
    {
      v3 = 0;
      while ( byte_50E2[v3] == ((unsigned __int8)byte_50E1 ^ a1[v3]) )
      {
        if ( (unsigned __int8)msg5 <= (int)++v3 )
          return 1;
      }
      return 0;
    }
    else
    {
      return 1;
    }
  }
  return result;
}
```
- Chương trình sẽ lấy input XOR với ```byte_50E1``` sao cho bằng với  ```byte_50E2[v3]```
- Dễ dàng viết được script sau:
```python=
data = [0x3D, 0x2A, 0x38, 0x12, 0x1B, 0x1F, 0x0C, 0x10, 0x05, 0x2C, 
  0x0B, 0x16, 0x0C, 0x18, 0x1B, 0x0D, 0x0A, 0x0D, 0x0E, 0x17, 
  0x1B, 0x12, 0x1B, 0x21, 0x38, 0x1B, 0x0D, 0x0A, 0x17, 0x08, 
  0x1F, 0x12, 0x03 ] 
key = 0x7E

flag = ""

for i in data:
    # Thực hiện phép XOR ngược lại để tìm ký tự gốc
    flag += chr(i ^ key)

print(flag)
# flag = CTFlearn{Ruhrfestspiele_Festival}
```
# 7. Rzeszow
- Chương trình yêu cầu ta nhập flag có độ dài là 20, định dạng CTFlearn{aaaaaaaaaa}.
```cpp=
strncpy(&v21, v3 + 9, 0xAu);
```
- Chường trình sẽ lấy phần bên trong flag lần lượt gắn với v21 đến v29
- Ta có phép biến đổi flag sau:
```cpp=
 else if ( v21 == kernelenc[(0xBAADF00D % (v21 * v21 * v21 + v21 * v21)) & 0x1FF]
                 && v22 == kernelenc[(0xBAADF010 % (v22 * v22 + v22 * v22 * v22 + 3)) & 0x1FF]
                 && v23 == kernelenc[(0xBAADF013 % (v23 * v23 + v23 * v23 * v23 + 6)) & 0x1FF]
                 && v24 == kernelenc[(0xBAADF016 % (v24 * v24 + v24 * v24 * v24 + 9)) & 0x1FF]
                 && v25 == kernelenc[(0xBAADF019 % (v25 * v25 + v25 * v25 * v25 + 12)) & 0x1FF]
                 && v26 == kernelenc[(0xBAADF01C % (v26 * v26 + v26 * v26 * v26 + 15)) & 0x1FF]
                 && v27 == kernelenc[(0xBAADF01F % (v27 * v27 + v27 * v27 * v27 + 18)) & 0x1FF]
                 && v28 == kernelenc[(0xBAADF022 % (v28 * v28 + v28 * v28 * v28 + 21)) & 0x1FF]
                 && v29 == kernelenc[(0xBAADF025 % (v29 * v29 + v29 * v29 * v29 + 24)) & 0x1FF]
                 && kernelenc[(0xBAADF028 % (v30 * v30 + v30 * v30 * v30 + 27)) & 0x1FF] == v30 )
```
- Với mỗi thứ tự v21 - v30, nó phải bằng kernelenc[index]
- index được tính bằng:
$$
 index = ((0xBAADF010 + 3i) modulo( input^3 + input^2 + 3i)) \& 0x1FF
$$
- Lấy dữ liệu từ mảng `kernelenc`.
- Ta có có scipt brute-force sau:
```python= 
kernelenc = (
    "W8Hj?1VESL^g4xwcvtW%humtEosd$Fq^dXPvi$#sSEe@o618Zl9.5PFrvC%O_E*LB"
    "%Igl8qur9SuLAp4MkK#pRzwJHI*Fn9mUs%MGK^RQKO.G*JFJvV%?VJpCpVF9eJuz5"
    "&kB!&_VF5DrF?U?jfm&x^9aC7X2(&cGGzbLbOsSOuBeq*ZT%fpc&9riTDO5X%RuTK"
    "I@vcqu#CsTAp$Q9WoXJv96.ySdB2EfMK*$NX?.U*aDrfPQQPhFB9cC6y0hMGvbgjB"
    "ogSux65gTL#Cm9TQt7nTayu9Vr%thh2GnnikE8JnIwlHfreZep^sZ6IrnXT#qu50L"
    "v.Rd_XPDfgwzWcJ3ISjKM!ftRllVyF$?RE_dcJT5&uKZJ!WsqR853uLzcs!8&VyRu"
    "TDsiq#6PdmBNlPI$tPi?wZ5$ACCf9yda!OkP.Dc73Nx.Nt1Rj0O.?P!sZDB^d0LN1"
    "qXR31!t?OZ#mm7SfZHPO*4gx1J0nyC^d2EKeq^f4h7mSqaIcMv0ZT@G0M"
)

flag = ""

key1 = 0xBAADF00D

for i  in range(10):
   cur_key = key1 + 3*i
   cur_offset = 3 * i
   
   for char in range(32, 127):
       idx = (cur_key % (char * char * char + char * char + cur_offset)) & 0x1FF
       if kernelenc[idx] == chr(char):
          flag += chr(char)
          
print(flag)
#flag = CTFlearn{K0nstancja}
```

# 8.Riga
- Load vào ida, ta có:
- Hàm mã hóa input : 
```cpp=
__int64 __fastcall HerbalTea0(char *input)
{
  bool v1; // zf
  __time_t tv_sec; // rax
  __int64 v3; // rdx
  __int64 v4; // rcx
  unsigned __int64 v5; // rax
  char v6; // dl
  unsigned __int8 v7; // al
  unsigned __int8 v8; // dl
  struct timeval v10; // [rsp+0h] [rbp-18h] BYREF

  v1 = gettimeofday(&v10, 0) == 0;
  tv_sec = 0;
  if ( v1 )
    tv_sec = v10.tv_sec;
  if ( tv_sec - potato0 > 2 || strlen(input) != 30 )
    return 0;
  v3 = *(_QWORD *)input;
  *((_DWORD *)input + 6) ^= 0xDEDEDEDE;
  v4 = 0;
  *((_WORD *)input + 14) ^= 0xDEDEu;
  *(_QWORD *)input = v3 ^ 0xDEDEDEDEDEDEDEDELL;
  v5 = *((_QWORD *)input + 2) ^ 0xDEDEDEDEDEDEDEDELL;
  *((_QWORD *)input + 1) ^= 0xDEDEDEDEDEDEDEDELL;
  *((_QWORD *)input + 2) = v5;
  do
  {
    v6 = input[v4];
    v7 = v6 + 17;
    if ( (unsigned __int8)(v6 + 17) > 126u )
    {
      if ( ((unsigned __int8)(v6 - 78) ^ 0xCB) != pickles0[v4] )
        return 0;
    }
    else
    {
      v8 = v6 + 112;
      if ( v7 < 32u )
        v7 = v8;
      if ( (v7 ^ 0xCB) != pickles0[v4] )
        return 0;
    }
    ++v4;
  }
  while ( v4 != 30 );
  return 1;
}
```
Chú ý:
![image](https://hackmd.io/_uploads/rkNWrWFUWl.png)
- Input của ta được lưu vào v4 , XOR với 0xDE, trong hàm mã hóa ta lại XOR 0xDE lần nữa => Input giữ nguyên.
Tổng quan: 
+ Lấy v7 = input + 17
+ Nếu v7 > 126: (input - 78 ) XOR 0xCB
+ Nếu v7 < 126 : ( input ) XOR 0xCB
+ Nếu v7 < 32 : (input + 95) XOR 0xCB
+ Sau đó sẽ được so sánh với mảng `pickles0`.
=> Ta viết được script sau:
```python=
data =[
  0x9F, 0xAE, 0x9C, 0xB6, 0xBD, 0xB9, 0xEF, 0xEB, 0xE6, 0x9E, 
  0xB9, 0xEC, 0xB3, 0xB9, 0xE3, 0xB9, 0xBB, 0xA8, 0x89, 0xE3, 
  0xBD, 0xEF, 0xBB, 0x96, 0xB9, 0xED, 0xE3, 0x89, 0xB9, 0xE4 
]
flag = ""
for i in data:
    temp = (i ^ 0xCB)  - 17
    if temp < 32:
       temp += 95
    flag += chr(temp)
       
print(flag)
// flag : CTFlearn{Daugava_R1ver_Latv1a}
```
# 9.Rotterdam
![image](https://hackmd.io/_uploads/S1RuKAn8Wl.png)
- Bài này yêu cầu ta chỉ nhập phần kernel.
- Load thử vào ida thì thấy chương trình phức tạp hơn hẳn mấy bài easy. 
![image](https://hackmd.io/_uploads/Sk3tqC38-e.png)
- Tại đây ta biết được input phải bé hơn 64 kí tự ( 40h)
## Part 1
- ![image](https://hackmd.io/_uploads/ByoSs0nUWl.png)
- Kiểm tra phần 1 , có thể thấy chương trình gọi rất nhiều hàm `_GeTData` ![image](https://hackmd.io/_uploads/SJn9jRh8-g.png)
- đây có vẻ là 1 bảng tra giá trị được truyền vào của rax sau đó trả về 1 giá trị nào đó . Sau các lệnh gọi hàm sẽ được cộng dồn vào rbx, cuối cùng mang đi XOR với 8 byte đầu của input .
- Ta có công thức sau : ` part1 ^ rbx = 0x4B227FF781D59A56 `  để thấy giá trị rbx nhanh nhất ta sẽ debug. `rbx=2A460D92F5A1F504`
- => part1 = 0x6164726574746f52 ->  (adrettoR) -> ( Rotterda) ( do cấu trức little endian)
- Sau đó kiểm tra kí tự tiếp theo có là `_` không.![image](https://hackmd.io/_uploads/HJN_xJ68Zx.png)

## Part 2 
![image](https://hackmd.io/_uploads/H1jalypLbx.png)
 tương tự như trên ta có rax = `0xE2F2CEF6` sau đó + với rbx , kết quả phải bằng `0x15764FF46`
- `part2 + 0xE2F2CEF6 = 0x15764FF46` => part 2 = `0x74723050` -> (tr0P) -> P0rt.
- Cuối cùng thêm `_`.![image](https://hackmd.io/_uploads/rJzazJ6I-g.png)

## Part 3
![image](https://hackmd.io/_uploads/rymTQkaUWe.png)
Phép trừ `rcx, rbx` kết quả sẽ được lưu vào rcx.
- input của ta sẽ được lưu vào rax rồi sang rcx. -> rcx là input
- => Dựa vào đoạn mã trên, t có công thức sau:
` part3 - rbx = 0x17D4A53553`, `rbx = 0x4D998C32FF` => part 3 = 0x656E316852  -> en1hR  -> Rh1ne
- Cuối cùng thêm `_`![image](https://hackmd.io/_uploads/HyMtdJpLWg.png)

## Part 4 
![image](https://hackmd.io/_uploads/r1wdAkp8Zl.png)
- ở đây ta có lệnh `mul rbx` sẽ lấy rax * rbx , kết quả sẽ được lưu vào rax, rdx , trong đó rdx sẽ chứa  bit cao, rax sẽ chứa bit thấp. 
- Dựa vào phần so sánh r10 và rax, r11 và rdx ta có:
- r10 sẽ chứa phần bit thấp là `0x37F7D400A77B9BE`
- r11 sẽ chứa phần bit cao là `0x6A87544938`
- Ta có công thức sau:
- `part4 * rbx = r11:r10` ; rbx = `0xDEB4FA4D998C32FF`
- => `part4 = 0x6A87544938037F7D400A77B9BE / 0xDEB4FA4D998C32FF` = `0x7A74316C42` -> zt1lB -> Bl1tz
- Tiếp tục thêm `_`![image](https://hackmd.io/_uploads/H1Ah-gp8bx.png)
## Part 5
![image](https://hackmd.io/_uploads/S148Mx68bx.png)
- Ta có phép chia div rcx : chia `rax` cho `rcx` rồi lưu  kết quả vào `rax` , còn `rdx` sẽ mang số dư. Ở trên ta có `rax` sẽ mang giá trị của `rbx`
- Tương tự, ta có phép gán `mov  r10, rax` và `mov r11, rdx` => ta có:
+ r10 : chứa thương số
+ r11 : chứa số dư
+ rax (rbx) : số bị chia
+ rcx : số chia  ( part 5)
có công thức sau : `rcx = (rax - r11)/ r10` ; `r10 = 0x4F5352` ; `r11 = 0x55930DBBE` ; `rax = 0x1F6FF5218C40DE9C`
=> part 5 = rcx = `0x6574743157` -> ett1W -> W1tte
## Flag
Ghép lại ta có : `Rotterda_P0rt_Rh1ne_Bl1tz_W1tte` 
![image](https://hackmd.io/_uploads/rJlQse6Lbx.png)
 
# 10. Roma
![image](https://hackmd.io/_uploads/rkGY9LQuZe.png)
![image](https://hackmd.io/_uploads/rJAs9LXu-g.png)
- `lazio` : Kiểm tra 9 kí tự đầu và kí tự cuối có đúng format không, copy phần `kernel` vào `dest`.
- nếu dest[7] = `m` thì `Tuscany`  = 41672 không thì `30898`
- nếu dest[13] = `T` thì `Umbria` = 20417 không thì `58356`
![image](https://hackmd.io/_uploads/BJ0799SO-x.png)
![image](https://hackmd.io/_uploads/ryqzi9ruWe.png)
Ta có thể lấy rawdata bằng cách chạy lệnh trên![image](https://hackmd.io/_uploads/HynNocSu-x.png)
đoạn này sẽ là `APULIA ` của ta.
Đoạn mã hóa chính của ta sẽ làm hàm `calabria`.
```cpp=
__int64 __fastcall Calabria(const char *s, char a2)
{
  char *v2; // rsi
  unsigned int v3; // eax
  size_t v4; // rax
  __int64 v5; // r8
  int v6; // r14d
  __int64 v7; // rdx
  int v8; // r8d
  __int64 result; // rax
  __int64 i; // r14
  __int64 v11; // rax
  __int64 v12; // r8
  unsigned int v13; // r13d
  __int64 v14; // rbp
  int v15; // r8d
  int v16; // r9d
  int v17; // ebx
  size_t v18; // [rsp+0h] [rbp-448h]
  int v20; // [rsp+Ch] [rbp-43Ch]
  _DWORD v21[256]; // [rsp+10h] [rbp-438h] BYREF
  char v22; // [rsp+410h] [rbp-38h] BYREF

  v2 = (char *)v21;
  v3 = *(_DWORD *)Umbria + (*(_DWORD *)Tuscany << 16);
  do
  {
    v2 += 4;
    *((_DWORD *)v2 - 1) = 48271 * (unsigned __int64)v3 % 0x7FFFFFFF;
    v3 = 48271 * (unsigned __int64)v3 % 0x7FFFFFFF;
  }
  while ( &v22 != v2 );
  v4 = strlen(s);
  if ( v4 )
  {
    if ( a2 )
    {
      v18 = v4;
      v20 = 0;
      for ( i = 0; ; i = v11 )
      {
        v12 = (unsigned __int8)s[i];
        v13 = (unsigned __int8)v12;
        v14 = (unsigned __int8)((unsigned int)v21[i]
                              % (unsigned __int64)(v12 + v12 * v12 * (v12 * (37 * v12 + 23) + 9) + 37));
        __printf_chk(
          1,
          "Kernel[%3d] '%c' ascii %3d maps to position %4d 0x%08x\n",
          i,
          (unsigned __int8)v12,
          (unsigned __int8)v12,
          v14,
          v21[i]);
        v15 = *((_DWORD *)&Apulia + v14);
        v16 = v13 + v21[v14];
        if ( v15 == v16 )
        {
          __printf_chk(1, "Woot Woot you found a match! %c\n\n", v13);
          v11 = i + 1;
          if ( v18 == i + 1 )
          {
LABEL_21:
            v17 = i;
            v6 = v20;
            v8 = v17 + 1;
            goto LABEL_11;
          }
        }
        else
        {
          ++v20;
          __printf_chk(1, "Sorry Dude, %3d) %c 0x%08x does not match 0x%08x :-( \n\n", i, v13, v15, v16);
          v11 = i + 1;
          if ( v18 == i + 1 )
            goto LABEL_21;
        }
      }
    }
    v5 = 0;
    v6 = 0;
    while ( 1 )
    {
      v7 = (unsigned __int8)((unsigned int)v21[v5]
                           % ((unsigned __int8)s[v5]
                            + (unsigned __int8)s[v5]
                            * (unsigned __int64)(unsigned __int8)s[v5]
                            * ((unsigned __int8)s[v5] * (37LL * (unsigned __int8)s[v5] + 23) + 9)
                            + 37));
      if ( v21[v7] + (unsigned __int8)s[v5] != *((_DWORD *)&Apulia + v7) )
        ++v6;
      if ( v4 == v5 + 1 )
        break;
      ++v5;
    }
    v8 = v5 + 1;
LABEL_11:
    if ( v8 == 20 )
    {
      result = 1;
      if ( !v6 )
        return result;
      if ( a2 )
        __printf_chk(1, "There were %d errors.\n", v6);
    }
  }
  return 0;
}
```
Ta có:
- `v3` sẽ tính seed với `v3 = Umbria + (Tuscany << 16)`
![image](https://hackmd.io/_uploads/ryMHhcBuZl.png)
- Khởi tạo 1 mảng 256 phần tử là `v21` dựa trên seed.
- Tiếp đó chương trình lấy từng phần tử  trong input là `v12` tính `d = (v12 + v12*v12*(v12*(37*v12+ 23)+9)+ 37)`
- Lấy cái mảng v21 phía trên `% d` lưu vào `v14`
-  Tính : `v16` = `v12 + v14` rồi so sánh với mảng `APULIA` tại vị trí `v14`, ở đây ta cần tìm `v12`.
 
Ta có script sau:
```python=
APULIA = [
0x759f7565,0x4e10b5f6,0x60c0faf7,0x43db873e,0x1ec87c13,0x6cdf0a8e,0x1c0bf080,0x6f0a293f,
0x7c9ed25f,0x3f106e5b,0x4b1345b8,0x169da4aa,0x66a9761c,0x4b1b0053,0x48018bd4,0x5b59a6dd,
0x5d45e8d0,0x70bd6a98,0x13dca11f,0x1e5ecc00,0x1476ca83,0x2ac328b2,0x34b55968,0x1ea84865,
0x34f099b3,0x431679af,0x7a93f5fe,0x210fc6db,0x0d9bf71c,0x23452e6c,0x01847832,0x20ff5e82,
0x77d63584,0x3fd22ac6,0x7d93453e,0x4bcc2d12,0x47d0a794,0x5874b9f3,0x2184f665,0x5e0470d5,
0x473d79ca,0x70783cc7,0x1f8ede19,0x0bc6b936,0x03afbe2c,0x1e7d62eb,0x1c7cec9c,0x273d8ed8,
0x1ffffce1,0x5d7f6174,0x4581ec19,0x3c9dfe13,0x62b322d6,0x2f6d784d,0x623792e8,0x2cc57e00,
0x0a85ac95,0x0b2eb30d,0x0a3eecf2,0x6ed36e3a,0x2ce8fa0f,0x2d885943,0x10904a5a,0x36dd8b9c,
0x58109f7c,0x6619d88e,0x033a3a86,0x104cd226,0x0517169d,0x4c316910,0x589d0caf,0x54b89df0,
0x66f52fe7,0x11fdb0d9,0x5a7128d2,0x1ed6aea7,0x61fc4aea,0x02cee6af,0x02a8290f,0x79df764a,
0x2e72c718,0x3c210546,0x5600ad9f,0x099896fb,0x6ade1d29,0x4f444c9c,0x6f329279,0x407a67cf,
0x685e8102,0x334bbc81,0x45695c21,0x255fbe24,0x2feb0aea,0x6017f9dc,0x488c828e,0x3605fa2b,
0x10b9edbf,0x622bfbce,0x2354419f,0x1c191d7d,0x236d2450,0x705c4437,0x0555cde5,0x7de8c37c,
0x445ff400,0x286fd50a,0x3693ee0d,0x1f2ddcca,0x189e074b,0x4d4b1e1f,0x56d8a3b5,0x1afd864c,
0x42060213,0x4aa5d4e7,0x7ac7b3cd,0x3d410a5f,0x7a9b434c,0x01cdfcbc,0x4779a2f1,0x4081a2c8,
0x3ba5a0d1,0x7352cb43,0x38620df9,0x00af2153,0x7e0f7047,0x40e1066c,0x7e4b56b7,0x5f904305,
0x527f958b,0x46f3bbd0,0x1fbda11e,0x7d182d42,0x217c2e39,0x660d953c,0x7aee31f8,0x178c734e,
0x4be10261,0x203bb475,0x59c272f3,0x6fb300d4,0x596fcf92,0x1190b718,0x15f39da6,0x2a8ff765,
0x7fdf6c4e,0x011b1e5b,0x08478b99,0x2a2c9314,0x4ac5bbc6,0x7a2338c2,0x171a52d8,0x3c583686,
0x7d09c406,0x0411f949,0x78f41c03,0x54a1f231,0x34010077,0x4896aaa2,0x312578b8,0x784707bf,
0x591e34b1,0x76431ed7,0x59cde2d3,0x5c442727,0x167f1339,0x62f429b4,0x14db8aef,0x606a29e8,
0x51e00b40,0x4433404a,0x3ba5903b,0x671929cd,0x119d666b,0x6dd70675,0x43a6ddd2,0x54e01e8e,
0x7f56b594,0x4ea1cfef,0x40e159c7,0x3ba66add,0x0822ff10,0x3e91e1cf,0x15180f9a,0x739ff56c,
0x0e4bad81,0x0f7ea68d,0x29bfdc1b,0x3799838a,0x4b22e685,0x19789679,0x4894e0af,0x5feec7e1,
0x70d5ffa2,0x2ef464a3,0x34263779,0x31d9bfcb,0x41582553,0x3b6bfdef,0x7f7b7957,0x62c51eb9,
0x6e8357f1,0x2faad388,0x13763c32,0x33173594,0x151e8fc6,0x3d75c114,0x4e4f9abf,0x33e13bcd,
0x6268c1b0,0x66865950,0x6e6e32bc,0x1ca41c0c,0x03f39fcc,0x1e2e8b72,0x0a1ede3c,0x5227de33,
0x2b4e37e7,0x2182b86a,0x372964fe,0x3615f7e8,0x5803e1ab,0x03aea310,0x4e22dff6,0x41a0faab,
0x60ce6b63,0x29f40173,0x200b02c2,0x7bf829c8,0x7dfd2ba5,0x4c3e5a62,0x60fab566,0x48e9ab8d,
0x544957f3,0x714cc70f,0x2bc11ab2,0x402a128d,0x3ccdc917,0x165a98ce,0x047d5366,0x0b1bb10e,
0x0a33dafa,0x479f32cc,0x6b05d4e6,0x1072333d,0x0d22985f,0x3df2fba0,0x0b501e3a,0x27c3ab18,
0x67b258db,0x6587efd8,0x0ad0a1f9,0x4125c005,0x1cc12f71,0x6e8dd43a,0x68dd89a2,0x449fe545
]
Tuscany = 41672
Umbria = 58356
flag =""
# seed
v3 = Umbria + (Tuscany << 16)
# tạo mảng 256 phần tử
v21 = []
for i in range(256):
    value = (48271 * v3) % 0x7FFFFFFF
    v21.append(value)
    v3 = value
for i in range(20):
    for v12 in range(32,127):
        d  = v12 + v12 * v12 * ( v12 * (37 * v12 + 23) + 9 ) + 37
        v14 = (v21[i] % d ) & 0xFF
        if (v21[v14] + v12) & 0xFFFFFFFF == APULIA[v14]:
            flag += chr(v12)
print(flag)
# flag = CTFlearn{K1ng_R0mulus_Of_R0ma}
```
