# Bridge2AE – Chuyển layer từ Photoshop / Illustrator sang After Effects

Đây là panel CEP chạy bên trong **Photoshop** và **Illustrator**. Bạn chọn layer hoặc đối tượng, bấm **Gửi**, và panel sẽ dựng chúng ngay trong comp của **After Effects** qua BridgeTalk. Không cần export file hay import thủ công.

## Cài đặt (chỉ cần làm một lần)

1. Đóng Photoshop, Illustrator và After Effects.
2. Trên Windows, chuột phải vào `install_windows.bat` và chọn **Run as administrator**. Trên macOS, chạy `install_mac.command`. Trình cài sẽ:
   - cài panel cho PS và AI, rồi bật `PlayerDebugMode`;
   - chép hai file **loader** nhỏ vào After Effects: `Bridge2AE_Listener.jsx` vào `Scripts\Startup` (tự chạy khi mở AE và chờ nhận layer) và `Bridge2AE Receiver.jsx` vào `Scripts\ScriptUI Panels` (panel trạng thái). Hai file này luôn nạp code mới nhất từ thư mục panel, nên không bao giờ cần cài lại.
3. Mở After Effects trước, rồi mới mở Photoshop hoặc Illustrator.
4. Mở các panel:
   - **AE:** `Window › Bridge2AE Receiver.jsx`. Dòng trạng thái phải là *Listening for Photoshop / Illustrator…*
   - **PS:** `Window › Extensions (Legacy) › Bridge2AE`
   - **AI:** `Window › Extensions › Bridge2AE`

   Khi đã kết nối, chấm trên panel PS/AI chuyển xanh và hiện **AE ✓**.
5. Trong AE, kiểm tra tùy chọn `Edit › Preferences › Scripting & Expressions › Allow Scripts to Write Files and Access Network` đã được bật. Trên máy bạn tùy chọn này đã bật sẵn.

Nếu chưa cài được listener vào thư mục Startup, bạn vẫn dùng được: trong AE, chọn `File › Scripts › Run Script File…` rồi chạy `AfterEffects/Bridge2AE Receiver.jsx`. Cách này mở cửa sổ nhận và nó sẽ nghe cho tới khi bạn đóng AE.

## Cập nhật (từ v1.3)

Sau lần cài này, bạn **không cần chạy file cài nữa**. Mục **Cập nhật** trên panel PS/AI có:
- **Kiểm tra cập nhật:** hỏi máy chủ xem có bản mới không. Panel cũng tự kiểm tra khi mở và cứ 2 giờ một lần.
- **Tự động cài khi có bản mới** (mặc định bật): có bản mới là panel tự tải và cài. Nếu tắt ô này, panel hiện dải xanh **Có bản mới… [Cập nhật ngay]** để bạn bấm.
- **Cập nhật từ file .zip…:** chọn file `Bridge2AE_vX.Y.zip` được gửi cho bạn là xong.

Khi cập nhật, panel sẽ:
1. ghi đè code mới vào thư mục panel, có sao lưu và tự khôi phục nếu lỗi;
2. làm mới loader trong After Effects;
3. tự tải lại chính nó.

Panel ở ứng dụng còn lại (PS hoặc AI) sẽ tự phát hiện bản mới trong khoảng 10 giây và tải lại. After Effects nạp lại code dựng layer trước **mỗi lần nhận**, nên **không cần khởi động lại AE**.

**Nguồn cập nhật online:** điền link `update.json` trong mục *Nguồn cập nhật*, hoặc link sẽ được cài sẵn ở bản sau. Khi chưa có link, chỉ dùng được *Cập nhật từ file .zip…*.

### Kết nối hoạt động thế nào
- **Receiver** (ưu tiên): panel PS/AI thả một file lệnh vào `Documents\Bridge2AE\_inbox`. Listener trong AE kiểm tra thư mục này mỗi giây, dựng layer, rồi ghi kết quả ngược lại. Cách này không phụ thuộc BridgeTalk.
- **BridgeTalk** (dự phòng): gửi lệnh trực tiếp sang AE. Panel chỉ dùng cách này khi listener không chạy.

### Khi chấm vẫn không xanh
Bấm **chẩn đoán** ở góc khung Nhật ký, bôi đen phần kết quả rồi gửi cho tôi. Phần kết quả cho biết:
- script đã nạp chưa;
- listener trong AE có đang chạy không (`receiverAlive`);
- BridgeTalk có thấy AE không.

## Cách dùng

1. Mở After Effects và kiểm tra panel **Bridge2AE Receiver** đang ở trạng thái *Listening*.
2. Trong PS hoặc AI, chọn một trong các nút:
   - **Nhập nguyên file ➜ AE:** chuyển mọi layer đang hiện của file PSD, hoặc mọi layer và đối tượng của file AI, sang một **comp mới đúng kích thước** canvas/artboard. Không cần chọn gì trước.
   - **Gửi vùng chọn ➜ AE:** chỉ chuyển các layer hoặc đối tượng đang chọn.
   - **Tất cả → PNG:** chuyển mỗi layer hoặc đối tượng thành một ảnh.
   - **Gộp thành 1 PNG:** gộp toàn bộ vùng chọn thành một ảnh.

### Hai kiểu "Nhập nguyên file" (chọn trong mục Đích trong After Effects)
- **Như AE: import file gốc** (mặc định): kết quả giống hệt khi bạn tự `File › Import` file PSD/AI dạng *Composition – Retain Layer Sizes*, kể cả layer ẩn, group và cách AE xử lý layer style.
  - **Photoshop:** panel lưu một bản sao PSD ở chế độ *Maximize Compatibility* (giúp AE đọc được những PSD trước đây import lỗi), rồi đổi các layer chữ thành text sửa được nếu mục Chữ đang chọn "Text layer".
  - **Illustrator:** AE import từ file .ai đã lưu, nên hãy lưu file trước (Ctrl+S). Nếu mục Vector đang chọn "Shape layer", panel tự chạy *Create Shapes from Vector Layer*.
- **Bridge2AE dựng lại:** panel tự dựng từng layer: chữ, shape vector, layer style sửa được, PNG đúng toạ độ (các phần bên dưới).

### Giữ đúng vị trí và kích thước
- Mọi toạ độ được tính theo góc trên trái của canvas PSD hoặc artboard AI đang chọn. Layer trong AE có scale 100%. Mặc định vị trí là **Đúng toạ độ file**.
- **Ảnh PNG** được canh theo lưới pixel của file và đặt anchor ở góc trên trái, nên không lệch dù chỉ nửa pixel. Ở AI, hiệu ứng như shadow hay glow được expand trước khi xuất nên không bị cắt mất.
- **Shape** giữ nguyên toạ độ của từng điểm neo. Stroke *inside/outside* của PS được dựng lại bằng Offset Paths, nên độ dày và kích thước giữ nguyên.
- **Chữ:** anchor nằm ở đường baseline đầu tiên, giống trong PS/AI. Area/paragraph text được đổi tạm sang point text để lấy đúng baseline và đúng chỗ xuống dòng. Panel cũng giữ tracking, leading, co giãn ngang/dọc, baseline shift và góc xoay.
- **Group / layer (Precomp):** mỗi group trở thành một precomp đúng kích thước file, đặt ở toạ độ (0,0), nên nội dung bên trong không bị dịch. Group pass-through được bật *Collapse Transformations* để blend mode vẫn tác động xuống các layer bên dưới.
- **Clipping mask PS** được dựng lại thành track matte trong AE (cần AE 2023 trở lên). **Clipping group AI** trở thành precomp có mask vector.
- **Layer style của Photoshop** (Drop Shadow, Inner Shadow, Outer/Inner Glow, Bevel & Emboss, Satin, Color Overlay, Stroke) được dựng lại thành **layer style trong After Effects** (Layer › Layer Styles), vẫn sửa được. Nội dung layer (chữ, shape, ảnh) được chuyển riêng, không gộp hiệu ứng vào. Panel cũng giữ góc global light và Fill Opacity. Hiệu ứng AE chưa nhận qua script (Gradient/Pattern Overlay, stroke gradient, hiệu ứng lặp cùng loại) được **gộp vào ảnh**, các hiệu ứng còn lại vẫn sửa được. Nếu hiệu ứng phải gộp nằm ngoài hình (ví dụ drop shadow thứ hai), panel gộp toàn bộ hiệu ứng của layer đó vào ảnh để không bị sai hình.
- Ô **Gộp layer style vào ảnh PNG** (mặc định tắt): bật lên nếu bạn muốn hiệu ứng được gộp vào ảnh, giống 100% nhưng không sửa được.
- **Layer ẩn:** ô **Nhập cả layer ẩn** (mặc định bật) đưa cả layer và đối tượng đang ẩn trong PS/AI sang AE, ở trạng thái **tắt mắt**, để bạn bật lên khi cần.
- Hiệu ứng của Illustrator (Effect › Stylize…) không đọc được qua script. Đối tượng chuyển thành PNG vẫn giữ hiệu ứng, còn đối tượng chuyển thành shape thì không giữ.

### Bảng chuyển đổi

| Nguồn | Lựa chọn |
|---|---|
| Vector (path, compound path, shape layer PS) | **Shape layer** · hoặc **PNG** |
| Chữ | **Text layer** sửa được · **Shape** (outline) · **PNG** |
| Group / layer AI | **Precomp** (mặc định) · **1 shape layer** (AI) · **Tách phẳng** · **1 PNG** |
| Ảnh / smart object / layer có hiệu ứng | **PNG** trong suốt, đúng vị trí |

## File ảnh được lưu ở đâu

Mỗi lần gửi, panel tạo một thư mục `Documents/Bridge2AE/<tên file>_<thời gian>/`, gồm `data.json` và các file PNG. Nếu project AE **đã được lưu**, ảnh sẽ được chép thêm vào `Bridge2AE_Assets/` cạnh file .aep, và footage trỏ tới bản chép này.

Nếu AE chưa mở khi bạn bấm gửi, dữ liệu vẫn được lưu. Để nhập lại, bấm **Import a package manually…** trên panel Bridge2AE Receiver trong AE rồi chọn thư mục gói.

## Giới hạn hiện tại

- Bản này chỉ chuyển một chiều PS/AI → AE. Chưa có chiều ngược AE → AI.
- Các phép trừ/giao shape trong PS được xấp xỉ bằng fill rule even-odd.
- Chữ có nhiều kiểu trong cùng một khung chỉ giữ kiểu của ký tự đầu. Nếu máy thiếu font, AE sẽ thay font khác nên độ rộng chữ có thể lệch.
- Chữ chạy theo path và clipping group có đường clip phức tạp sẽ được chuyển thành PNG.
- Adjustment layer của PS được bỏ qua.
- File AI có nhiều artboard: panel chỉ lấy **artboard đang chọn** làm gốc toạ độ và kích thước comp.
- Nếu máy có nhiều bản AE, panel gửi sang bản **đang chạy**.

## Cấu trúc

```
Bridge2AE/
  CSXS/manifest.xml     khai báo panel (PS 2019+, AI 2019+)
  index.html, css/, js/main.js   giao diện panel
  jsx/host.jsx          bộ nạp
  jsx/common.jsx        JSON, file, BridgeTalk
  jsx/ai.jsx            đọc vùng chọn trong Illustrator
  jsx/ps.jsx            đọc layer trong Photoshop
  jsx/ae_receiver.jsx   dựng layer trong After Effects (thư viện)
AfterEffects/
  Bridge2AE_Listener.jsx    script khởi động AE: tự nhận layer
  Bridge2AE Receiver.jsx    panel AE: trạng thái + nhập thủ công
```
