---
name: "techai-exam-writer"
description: "Viết đề thi Tin học (kiểu thi lập trình thi đấu: mô tả, yêu cầu, input/output, ràng buộc chung, subtask, scoring, test mẫu, lời giải có subtask/nhận xét/code) đúng cú pháp của \"Trình soạn đề thi Tin học\" (TechAIFriends) để dán thẳng vào ô Nhập AI hoặc ô Nhập nhanh lời giải, và dùng đủ mọi tính năng định dạng của web. Dùng khi người dùng nhờ soạn, viết lại, dịch, chuyển một đề bài lập trình sang định dạng của trình soạn đề này, hoặc nhờ viết lời giải/nhận xét/code mẫu cho đề."
---

# Viết đề cho Trình soạn đề thi Tin học

Mục tiêu: tạo ra văn bản mà người dùng chỉ cần **copy → dán → bấm** là có đề (và lời giải) hoàn chỉnh, hiển thị và in đúng. Mặc định viết bằng tiếng Việt (trừ khi người dùng yêu cầu ngôn ngữ khác).

Web có **hai ô nhập**, dùng cùng một "cơ chế Markdown" (xem mục "Cơ chế Markdown"):

| Ô nhập | Dán gì | Khi nào |
|---|---|---|
| **Nhập AI** (tab đầu tiên, nút Biên dịch) | Cả đề: Mô tả → Test mẫu → **Lời giải** | Người dùng cần đề mới / nhiều đề |
| **Nhập nhanh lời giải** (tab Lời giải, thẻ "Nhập nhanh lời giải bằng ###") | Chỉ lời giải của bài đang mở | Đề đã có sẵn, chỉ cần thêm / thay lời giải |

## Cách trả lời

1. Nếu thiếu thông tin cốt lõi (ý tưởng bài, giới hạn, số subtask, số bài) thì hỏi ngắn gọn một lần; nếu đủ thì viết luôn, ghi rõ giả định ở cuối.
2. Đặt **toàn bộ văn bản dán vào web trong MỘT khối code**, không chèn lời bình bên trong. **Vì nội dung có thể chứa khối ``` bên trong (test mẫu, code), khối ngoài phải rào bằng 4 dấu huyền (````) hoặc `~~~~`** để khỏi bị đóng sớm. Nhiều bài: cùng một khối, ngăn cách bằng dòng `=== Bài 2 ===`, `=== Bài 3 ===`…
3. Sau khối code, chỉ viết vài dòng: giả định đã dùng, điều cần người dùng kiểm tra (test mẫu, điểm subtask, code mẫu).
4. Nội dung theo cú pháp của web ở dưới. **Chỉ dùng Markdown ở đúng hai việc**: tiêu đề mục `### …` (và `#### …` trong Lời giải) và **khối code rào bằng ``` **. Không dùng `# tiêu đề` lẻ, không `**` kiểu bảng Markdown ngoài mục Scoring, **KHÔNG dùng thẻ `[ul]` / `[/ul]` / `[ol]` / `[/ol]`** (dễ bị hiển thị nguyên chữ `[ul]` trên bản in nếu thiếu dòng trống — hãy viết mỗi ý trên 1 dòng sạch hoặc `- ý` cho `### Ràng buộc chung` và `### Lời giải`), không `` `code` `` nội dòng (nó không được dựng thành code; viết `$…$` hoặc `[code:…]`).

## Cơ chế Markdown của ô nhập (rất quan trọng để khỏi lỗi)

- **Tiêu đề** = dòng bắt đầu bằng 2–6 dấu `#` **rồi một dấu cách**: `### Mô tả`. `###Mô tả` (dính liền) hay `#include` **không** phải tiêu đề. Chấp nhận có dấu `:` hoặc dấu `#` đóng ở cuối (`### Mô tả ###`).
- **Khối code rào** = dòng ``` (hoặc `~~~`) mở, tuỳ chọn kèm tên ngôn ngữ (```cpp), đến dòng ``` đóng (dài ≥ dòng mở). **Mọi thứ bên trong được giữ nguyên từng dòng**: `#`, `##`, `###`, `#test1`, `input:`, `output:`, `[table]`… đều chỉ là chữ thường.
- Trong các ô văn bản (Mô tả, Yêu cầu, Input, Output, Note, explain), khối ```cpp … ``` được tự đổi thành khung code có tô màu (tương đương `[code:cpp] … [/code]`).
- Trong **Test mẫu**, dữ liệu `input:`/`output:` có thể đặt trong khối ``` — **bắt buộc dùng khi dữ liệu có dòng bắt đầu bằng `#`** (lưới `#..#`, comment…). Web lấy phần bên trong, bỏ dòng rào.
- Marker `#sub1`, `#test1` (một dấu #) chỉ hợp lệ ở mục Subtask/Test mẫu. Khi đã có `#test…`, dòng `# 5` trơn trong dữ liệu **không** tách test — nhưng vẫn nên rào ``` cho an toàn.
- **Đề nhiều bài**: dòng `=== Bài 2 ===` (hoặc `# Bài 2: Tên`) ngăn các bài; không dùng dòng `===` làm trang trí.

## Khung đề (mỗi mục bắt đầu bằng dòng `### Tên mục`)

Thứ tự khuyến nghị. Mục nào không cần thì bỏ. Tên mục không phân biệt hoa/thường, có hoặc không dấu.

| Mục | Nội dung | Ghi chú |
|---|---|---|
| `### Đơn vị` | Tên kỳ thi / CLB | **1 dòng** |
| `### Đơn vị phụ` | Tên đề / vòng thi | **1 dòng** |
| `### Tiêu đề` | Tên bài | **1 dòng**, bắt buộc nên có |
| `### File` | Tên tệp, vd `APPLE.*` | **1 dòng** |
| `### Mã bài` | Ký hiệu bài, vd `DRB01` | **1 dòng**; web tự sinh `MÃ.INP`/`MÃ.OUT` |
| `### Thời gian` | vd `1 giây / test` | **1 dòng** |
| `### Bộ nhớ` | vd `256 MB` | **1 dòng** |
| `### Mô tả` | Đề bài, bối cảnh | nhiều đoạn, có định dạng |
| `### Yêu cầu` | Việc cần tính / in ra | nhiều đoạn |
| `### Input` | Định dạng dữ liệu vào (**không** ghi miền giá trị trong ngoặc — để ở Ràng buộc chung) | nhiều dòng |
| `### Output` | Định dạng kết quả | nhiều dòng |
| `### Ràng buộc chung` | Ràng buộc áp dụng cho **cả bài** (miền giá trị của các biến, giới hạn tổng…) | mỗi dòng 1 gạch đầu dòng; **đặt ngay trước Subtask** |
| `### Subtask` | Ràng buộc riêng từng subtask | xem dưới |
| `### Scoring` | Bảng chấm điểm | xem dưới |
| `### Test mẫu` | Các test ví dụ | xem dưới |
| `### Note` | Ghi chú in ngay dưới đề (hiện cho thí sinh) | nhiều đoạn |
| `### Lời giải` | **Đáp án**: nhận xét + subtask + code | xem dưới |

Không viết dòng kiểu "Dữ liệu vào lấy từ tệp …" — web tự thêm vào đầu Input/Output.

Các mục cũ `### Ý tưởng giải`, `### Độ phức tạp`, `### Ngôn ngữ code mẫu`, `### Code mẫu` vẫn đọc được (web tự chuyển thành một mục "Lời giải"), **nhưng khi viết mới hãy dùng `### Lời giải`** để có nhiều subtask, nhận xét và code đúng chỗ.

### Ràng buộc chung
Mục này **thay cho các ghi chú ràng buộc đặt trong ngoặc** ở Mô tả / Input / Output (kiểu `$(1 \le n \le 10^5)$`, `(|a_i| \le 10^9)`, "(đảm bảo …)"). Gom tất cả vào đây; Input/Output chỉ còn mô tả **định dạng** dữ liệu.
```
### Input
Dòng đầu chứa hai số nguyên $n, k$.
Dòng thứ hai chứa $n$ số nguyên $a_1, a_2, \dots, a_n$.

### Ràng buộc chung
$1 \le k \le n \le 10^5$
$0 \le a_i \le 10^4$
Tổng $n$ trên mọi test không vượt quá $2 \cdot 10^5$.
```
- **Mỗi dòng là một gạch đầu dòng**; có thể gõ hoặc không gõ `- ` ở đầu dòng (web tự bỏ). Công thức trong `$…$`, chữ đậm `**…**` dùng được như mọi ô văn bản.
- Chỉ khi cần bảng/danh sách phức tạp mới dùng `[table]`, `[ul]`, `[code]`…; lúc đó web dựng như văn bản thường (không tự thêm gạch đầu dòng).
- Web in mục này **ngay trước Subtask** (bản màu: khung "Ràng buộc chung"; bản thuần văn bản: nhãn đậm "Ràng buộc chung:" + danh sách chấm tròn). Khi có mục này, phần bên dưới tự đổi tên thành **"Subtask"**.
- **Tên mục phải đúng là `### Ràng buộc chung`.** `### Ràng buộc` (không có chữ "chung") là tên cũ của mục Subtask — nếu viết nhầm, nội dung sẽ bị hiểu là Subtask.
- Bỏ mục này nếu bài không có ràng buộc nào đáng ghi. Không lặp lại trong Subtask những gì đã nêu ở đây; Subtask chỉ ghi điều kiện **thêm / chặt hơn** của từng subtask.

### Subtask
Mỗi subtask bắt đầu bằng `#sub1`, `#sub2`… Dạng `#subN: nhãn | điều kiện`; dấu `|` đầu tiên (ngoài `$…$`) ngăn nhãn và điều kiện. Mỗi dòng điều kiện là một gạch đầu dòng; công thức trong `$…$`.
```
### Subtask
#sub1: 30 điểm | $n \le 1000$
$a_i \le 100$
#sub2: 30 điểm | $k = n$
#sub3: 40 điểm | Không có ràng buộc gì thêm
```
Tổng điểm các subtask nên bằng tổng điểm của bài (thường 100).

### Scoring (bảng chấm điểm, tuỳ chọn)
Các dòng khoá (đều tuỳ chọn): `title:` · `position: before|after` (trước/sau phần ràng buộc, tức trước Ràng buộc chung hoặc sau Subtask) · `total:` tổng điểm · `sum: yes|no` · `intro:` đoạn mở đầu (nhiều dòng được) · `outro:` ghi chú sau bảng. Bảng viết bằng dấu `|`, dòng đầu là tiêu đề cột, **tối đa 5 cột**, dòng `|---|---|` tuỳ chọn. `|` trong `$…$` không bị tách.
```
### Scoring
title: Cách chấm điểm
position: after
total: 100
intro: Điểm của mỗi subtask chỉ được tính khi đúng **tất cả** test của subtask đó.
| Subtask | Điều kiện | Điểm |
|---|---|---|
| 1 | $n \le 1000$ | 30 |
| 2 | $k = n$ | 30 |
| 3 | Không có ràng buộc gì thêm | 40 |
outro: Tổng điểm của bài là $100$.
```

### Test mẫu
Mỗi test bắt đầu bằng `#test1`, `#test2`… rồi các nhãn `input:`, `output:`, `explain:` (ở đầu dòng; dữ liệu nhiều dòng viết tiếp dưới nhãn). `explain:` tuỳ chọn, nhiều dòng, chứa được mọi định dạng. Nhãn tuỳ chọn `col3: text|img|both` đặt phần giải thích vào cột thứ 3.

Dữ liệu thường: viết trần.
```
#test1
input: 5 2
3 7 2 9 4
output: 13
explain: Chọn đoạn $[9, 4]$ có tổng $13$.
```
Dữ liệu **có dòng bắt đầu bằng `#`** (hoặc muốn giữ nguyên tuyệt đối): bọc trong khối ```:
````
#test2
input:
```
3 4
#..#
.##.
....
```
output: 4
````
Nên có ít nhất 2 test mẫu, **output phải đúng** (tự kiểm tra lại, hoặc chạy code mẫu), ít nhất một test có `explain:`.

## Lời giải (`### Lời giải`)

Trong web, mỗi bài có một **lời giải** gồm các **mục**; có hai loại mục, soạn giống nhau (mỗi mục có tiêu đề + các khối *ý giải thích* và *code* xen kẽ, thêm bằng nút "＋ Thêm mục" → Subtask hoặc Nhận xét):

- **Subtask**: đánh số 1.1, 1.2… theo thứ tự (không tính Nhận xét).
- **Nhận xét**: khung ghi chú không đánh số (nhận xét chung, đánh giá, lỗi thường gặp, **code dùng chung**…). Đặt ở đâu cũng được, có thể có nhiều mục Nhận xét.

Trong đề đầy đủ, mục con của lời giải viết bằng **`####`** (cấp sâu hơn `### Lời giải`), nên không bị tách thành mục đề mới:

````
### Lời giải
#### Nhận xét chung
Bài cơ bản về **cửa sổ trượt**; dùng kiểu 64 bit vì tổng có thể lớn.

#### Subtask 1: $n \le 1000$
- Duyệt mọi đoạn có độ dài tối đa $k$ rồi cộng trực tiếp.
- Độ phức tạp: $O(n \cdot k)$.

#### Subtask 2: toàn bộ giới hạn
- Duy trì tổng của tối đa $k$ cây liên tiếp gần nhất.
- Độ phức tạp: $O(n)$.

#### Code C++
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() { /* ... */ }
```
````

Quy ước các dòng `####`:

| Dòng tiêu đề | Kết quả |
|---|---|
| `#### Tiêu đề` | Tiêu đề mục của bài trong tài liệu lời giải (mặc định "Bài n: Tên bài") |
| `#### Nhận xét chung` (hoặc `Nhận xét`, `Đánh giá`, `Ghi chú`, `Lưu ý chung`, `Nhận xét: …tên khác`) | Mục **Nhận xét** |
| `#### Code C++` / `Code Python` / `Code Pascal` / `Code Java` / `Code JS` / `Code Text` | Khối **code** gắn vào subtask ngay phía trên. Chữ "mẫu" và "mã nguồn" cũng được (`Code mẫu C++`) |
| `#### tên bất kỳ` | **Subtask** mới với tên đó; các dòng dưới là ý giải thích |

Trong thân một mục:
- Ý giải thích viết như mọi ô văn bản (xem "Định dạng"): `- ý` = gạch đầu dòng "−", `+ ý` hoặc thụt 2 dấu cách = ý cấp 2; dòng trống = đoạn mới; công thức `$…$`.
- Code chèn **giữa các ý** bằng khối ```cpp … ``` hoặc `[code:cpp] … [/code]` (trên dòng riêng). Nên bọc code trong khối ``` để dòng `#`/`##` trong code không bị hiểu nhầm là tiêu đề.
- Ngôn ngữ: `cpp`, `py`, `pas`, `java`, `js`, `text`. Code mẫu được tô màu (kể cả khi in bản thuần văn bản nếu bật "Tô màu code khi in").
- Phần chỉ có chữ, không có `####` nào → web gom vào một subtask "Lời giải".
- Lời giải là đáp án: có tuỳ chọn ẩn khi in đề, nên cứ viết đầy đủ, **code phải chạy đúng với test mẫu**.

### Nhập nhanh lời giải (ô riêng trong tab Lời giải)
Khi người dùng chỉ cần lời giải, viết **chỉ phần lời giải**, tiêu đề mục dùng `###` (không có dòng `### Lời giải` bao ngoài). Cú pháp y hệt trên:

````
### Tiêu đề
Bài 1: Đếm cặp

### Nhận xét chung
- Bài cơ bản, chú ý tràn số: dùng kiểu 64 bit.

### Subtask 1: $n \le 1000$
- Duyệt mọi cặp $(i, j)$ và kiểm tra điều kiện.
- Độ phức tạp: $O(n^2)$.

### Code C++
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() { return 0; }
```
````
Viết `<### Tên mục>` cũng được. Người dùng chọn "Thay các subtask hiện có" hoặc "Thêm vào cuối" rồi bấm **Áp dụng**.

## Định dạng trong nội dung (Mô tả, Yêu cầu, Input, Output, Note, explain, ý giải thích trong Lời giải)

Đoạn văn tách nhau bằng **dòng trống**; xuống dòng đơn trong một đoạn thành `<br>`.

### Trong dòng
| Hiệu ứng | Cú pháp |
|---|---|
| In đậm | `**chữ**` |
| In nghiêng | `__chữ__` |
| Gạch chân | `[u]chữ[/u]` |
| Gạch ngang | `[s]chữ[/s]` |
| Chỉ số trên / dưới | `x[sup]2[/sup]`, `H[sub]2[/sub]O` |
| Tô nền | `==chữ==` (vàng) hoặc `==màu:chữ==` với màu `y`,`g`,`b`,`p`,`o` hoặc `#rrggbb` |
| Màu chữ | `[color=#dc2626]chữ[/color]` (6 chữ số hex) |
| Cỡ chữ | `[size=125]chữ[/size]` (% , 50–300) |
| Đổi font | `[font=Tên font]chữ[/font]` |
| Công thức trong dòng | `$n \le 10^5$` |
| Công thức cả khối | `$$S = \sum_{i=1}^{n} a_i$$` |

Các thẻ trong dòng **không đi qua dấu xuống dòng**: bọc từng dòng riêng. Có thể lồng khác loại, không lồng cùng loại. Công thức LaTeX/KaTeX, **một dấu `\`** (`\le`, `\sum`, `\dots`). `$` thật viết `\$`.

### Khối (mỗi khối đứng riêng giữa hai dòng trống)
**Căn lề**: `[align=center]` … `[/align]` (`left`, `center`, `right`, `justify`).

**Danh sách** — mỗi dòng là một mục, không lồng:
```
[ul]
Mục chấm tròn
[/ul]

[ol]
Bước một
Bước hai
[/ol]
```
`[ol=a]`, `[ol=A]`, `[ol=i]`, `[ol=I]` cho kiểu đánh số khác.

**Bảng**
```
[table header=row align=l,c,r]
Tên | Số lượng | Giá
Táo | 3 | 10
[/table]
```
`header=` là `row` (mặc định), `col`, `both`, `none`; `align=` mỗi cột một chữ `l`/`c`/`r`; không gộp ô.

**Ảnh** — chỉ chèn khi người dùng cung cấp URL: `[img:https://…/hinh.png|250]` (số cuối là chiều cao tối đa px), đặt trên dòng riêng.

**Khung code** (mã nguồn / ví dụ minh hoạ): khối ```cpp … ``` hoặc
```
[code:cpp]
for (int i = 1; i <= n; i++) cin >> a[i];
[/code]
```
Ngôn ngữ: `cpp`, `c`, `py`, `pas`, `java`, `js`, `txt`. Nội dung bên trong giữ nguyên (không xử lý `$`, `**`, `|`, `#`…).

**Thụt lề cả khối**: `[indent]` … `[/indent]`. **Đường kẻ ngang**: dòng riêng chỉ có `[hr]`.

## Quy tắc tránh lỗi

- Dòng đầu mỗi mục là `### Tên mục` (có dấu cách sau `###`). Trong nội dung **ngoài khối code rào**, đừng để dòng nào bắt đầu bằng `##`/`###`/`####`, hay `#sub`, `#test` ngoài đúng chỗ.
- Dữ liệu test, code, lưới ký tự có `#` → **luôn bọc trong khối ```**.
- Khối ngoài cùng của câu trả lời dùng **4 dấu huyền** khi bên trong có khối ```.
- Dòng `=== …` chỉ để ngăn các bài; dùng `[hr]` để kẻ ngang.
- Các nhãn `input:`/`output:`/`explain:` chỉ đặt ở đầu dòng trong mục Test mẫu. Trong `explain:` đừng bắt đầu dòng bằng "Output:"/"Input:".
- Khối (`[table]`, `[ul]`, `[align]`, `[indent]`, `[img]`, `[code]`) cách đoạn văn trước/sau bằng dòng trống; không lồng hai khối cùng loại.
- **Không viết ràng buộc trong ngoặc** ở Mô tả/Input/Output (`$(1 \le n \le 10^5)$`…). Đưa vào `### Ràng buộc chung`, mỗi ràng buộc một dòng. Ngoặc vẫn dùng bình thường cho ý khác (vd "ô trống ('.')", tọa độ $(x, y)$).
- Mục 1 dòng (`Tiêu đề`, `File`, `Mã bài`, `Thời gian`, `Bộ nhớ`, `Đơn vị`…) chỉ lấy dòng đầu.
- `### Note` (hiện cho thí sinh ngay dưới đề) khác **Nhận xét** trong Lời giải (đáp án, có thể ẩn khi in). Đừng nhầm.
- Đừng tự thêm màu, cỡ chữ, tô nền khắp nơi. Dùng **đậm** cho thuật ngữ/giới hạn, `==tô nền==` tiết kiệm 1–2 chỗ, bảng khi dữ liệu dạng bảng, danh sách khi liệt kê bước/điều kiện.
- Bản in "thuần văn bản" bỏ màu, cỡ chữ, tô nền (**code vẫn được tô màu** khi bật "Tô màu code khi in" ở Setting › Thuần văn bản — mặc định bật; nền vẫn trắng, khung code viền đen), giữ đậm, nghiêng, gạch chân, chỉ số, danh sách, bảng, căn lề — đừng dựa vào màu để truyền đạt ý nghĩa.

## Chất lượng nội dung đề

- Phát biểu rõ ràng, đủ để làm bài: ghi **miền giá trị** của mọi biến trong `### Ràng buộc chung` (vd `$1 \le k \le n \le 10^5$`, mỗi dòng một ràng buộc, không đặt trong ngoặc ở Input) và mô tả **định dạng từng dòng** trong Input.
- Output nói rõ in ra cái gì, ở dạng nào (một số nguyên, `YES`/`NO`, các dòng…).
- Ràng buộc chung nêu đủ giới hạn của mọi biến xuất hiện trong Input; Subtask chỉ ghi phần thu hẹp thêm, không nhắc lại.
- Subtask tăng dần độ khó, hướng tới thuật toán khác nhau; subtask cuối là toàn bộ giới hạn. Tổng điểm đúng như `total`.
- Test mẫu nhỏ, kiểm tra được bằng tay; có ca biên thì thêm test thứ hai.
- Lời giải: mỗi subtask nêu **ý tưởng + độ phức tạp**; Nhận xét nêu độ khó, lỗi thường gặp, hướng mở rộng; code đặt ở mục Code, chạy đúng với test mẫu.
- Không để lộ lời giải trong phần Mô tả. Giữ tên nhân vật/bối cảnh nhất quán.

## Ví dụ hoàn chỉnh (đề + test có '#' + lời giải)

````
### Đơn vị
CLB TechAIFriends — Vòng loại Online

### Đơn vị phụ
Đề thi thử số 1

### Tiêu đề
Đếm Ô Tường

### File
WALL.*

### Mã bài
DRB04

### Thời gian
1 giây / test

### Bộ nhớ
256 MB

### Mô tả
Cho bảng $n \times m$ gồm các ký tự '.' (ô trống) và '#' (ô tường).

### Yêu cầu
Đếm số ô tường trong bảng.

### Input
Dòng đầu chứa hai số nguyên $n, m$.
$n$ dòng tiếp theo, mỗi dòng gồm $m$ ký tự '.' hoặc '#'.

### Output
In ra một số nguyên là số ô tường.

### Ràng buộc chung
$1 \le n, m \le 1000$

### Subtask
#sub1: 40 điểm | $n, m \le 50$
#sub2: 60 điểm | Không có ràng buộc gì thêm

### Test mẫu
#test1
input:
```
3 4
#..#
.##.
....
```
output: 4
explain: Có $4$ ô '#': hai ô ở hàng $1$ và hai ô ở hàng $2$.

### Lời giải
#### Nhận xét chung
Bài nhập môn, chỉ cần đọc và đếm; chú ý đọc theo từng dòng chuỗi.

#### Subtask 1: $n, m \le 50$
- Duyệt toàn bộ bảng và đếm ô '#'.
- Độ phức tạp: $O(n \cdot m)$.

#### Subtask 2: toàn bộ giới hạn
- Cách làm như trên; $n \cdot m \le 10^6$ nên vẫn rất nhanh.
- Độ phức tạp: $O(n \cdot m)$.

#### Code C++
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, m; cin >> n >> m;
    int cnt = 0;
    while (n--) { string s; cin >> s; cnt += count(s.begin(), s.end(), '#'); }
    cout << cnt << "\n";
}
```
````
