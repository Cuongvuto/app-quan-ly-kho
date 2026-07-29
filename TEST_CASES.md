# Test cases — Ứng dụng quản lý kho

## 1. Chuẩn bị

- Cài bản APK mới nhất sau khi build lại.
- Nên kiểm tra ít nhất trên:
  - Một máy Android dùng **3 nút điều hướng**.
  - Một máy Android dùng **điều hướng bằng cử chỉ** (nếu có).
- Chuẩn bị quyền truy cập camera và thư viện ảnh.
- Ghi lại ảnh màn hình, model điện thoại và phiên bản Android nếu có lỗi.

## 2. Thanh điều hướng và giao diện chung

### TC-SPLASH-01 — Mở ứng dụng từ trạng thái đã đóng

**Thao tác:**

1. Đóng hoàn toàn ứng dụng.
2. Mở lại ứng dụng.
3. Quan sát từ lúc chạm icon đến khi trang Bán hàng xuất hiện.

**Kết quả mong đợi:**

- Hiển thị đúng logo cửa hàng, không có tên hoặc slogan.
- Không xuất hiện màn hình trắng hoặc logo cũ ở giữa hai giai đoạn.
- Logo nổi nhẹ, vòng aqua quay và thanh loading chuyển động mượt.
- Sau khoảng 2 giây, giao diện chính xuất hiện bằng hiệu ứng mờ dần.

### TC-SPLASH-02 — Mở lại khi có nhiều dữ liệu

**Điều kiện:** Ứng dụng đã có nhiều sản phẩm, hình ảnh và đơn hàng.

**Thao tác:** Đóng hoàn toàn rồi mở lại ứng dụng.

**Kết quả mong đợi:**

- Splash tiếp tục chuyển động trong lúc database khởi tạo.
- Không bị đứng hình hoặc thoát ứng dụng.
- Dữ liệu cũ hiển thị đầy đủ sau khi vào trang chính.

### TC-NAV-01 — Mở ứng dụng với 3 nút điều hướng Android

**Điều kiện:** Điện thoại đang dùng ba nút Back, Home và Recent Apps.

**Thao tác:**

1. Đóng hoàn toàn ứng dụng.
2. Mở lại ứng dụng.
3. Quan sát khu vực cuối màn hình.

**Kết quả mong đợi:**

- Thanh điều hướng hệ thống tự ẩn.
- Thanh tab của ứng dụng nằm sát cuối vùng hiển thị.
- Icon và tên của cả 5 tab nhìn thấy đầy đủ.
- Không có nút hoặc nội dung nào bị cắt.

### TC-NAV-02 — Gọi lại thanh điều hướng hệ thống

**Điều kiện:** Đang ở trong ứng dụng và thanh điều hướng hệ thống đã ẩn.

**Thao tác:**

1. Vuốt từ cạnh dưới màn hình lên.
2. Quan sát thanh điều hướng hệ thống và tab bar.
3. Chờ vài giây hoặc chạm lại vào nội dung ứng dụng.

**Kết quả mong đợi:**

- Thanh điều hướng hệ thống xuất hiện tạm thời.
- Người dùng vẫn bấm được Home hoặc Back.
- Tab bar không bị mất hoặc dịch chuyển sai vị trí.
- Thanh điều hướng hệ thống tự ẩn lại.

### TC-NAV-03 — Điều hướng bằng cử chỉ

**Điều kiện:** Điện thoại đang dùng điều hướng bằng cử chỉ.

**Thao tác:**

1. Mở ứng dụng.
2. Chuyển lần lượt qua 5 tab.
3. Vuốt Home và vuốt Back.

**Kết quả mong đợi:**

- Vạch điều hướng không che icon hoặc nhãn của tab.
- Tất cả tab đều bấm được.
- Cử chỉ Home và Back hoạt động bình thường.

### TC-NAV-04 — Bàn phím và tab bar

**Thao tác:**

1. Mở tab **Danh mục**.
2. Chạm vào ô nhập tên danh mục.
3. Quan sát tab bar khi bàn phím mở.
4. Đóng bàn phím.

**Kết quả mong đợi:**

- Tab bar ẩn khi bàn phím mở.
- Ô nhập không bị bàn phím che.
- Tab bar xuất hiện lại đúng vị trí sau khi đóng bàn phím.

### TC-NAV-05 — Chuyển đổi ứng dụng

**Thao tác:**

1. Mở ứng dụng quản lý kho.
2. Chuyển sang ứng dụng khác bằng Recent Apps.
3. Quay lại ứng dụng quản lý kho.

**Kết quả mong đợi:**

- Ứng dụng không bị treo hoặc màn hình trắng.
- Dữ liệu và tab đang mở được giữ nguyên.
- Tab bar vẫn không đè lên khu vực điều hướng hệ thống.

### TC-UI-01 — Hiển thị trên màn hình nhỏ

**Thao tác:**

1. Mở lần lượt cả 5 tab trên điện thoại màn hình nhỏ.
2. Cuộn từ đầu đến cuối mỗi màn hình.

**Kết quả mong đợi:**

- Tiêu đề, nút và số tiền không tràn khỏi màn hình.
- Không có chữ bị cắt bất thường.
- Card không chồng lên nhau.
- Có thể cuộn đến nội dung cuối cùng.

### TC-UI-02 — Chế độ chữ lớn

**Điều kiện:** Tăng kích thước chữ trong cài đặt Android.

**Thao tác:**

1. Mở lại ứng dụng.
2. Kiểm tra tab bar, danh sách sản phẩm và modal hóa đơn.

**Kết quả mong đợi:**

- Nội dung chính vẫn đọc được.
- Nút quan trọng vẫn bấm được.
- Không có chữ đè lên icon hoặc số tiền.

## 3. Danh mục

### TC-CAT-01 — Trạng thái chưa có danh mục

**Điều kiện:** Database chưa có danh mục.

**Thao tác:** Mở tab **Danh mục**.

**Kết quả mong đợi:**

- Hiển thị trạng thái trống rõ ràng.
- Có hướng dẫn tạo danh mục đầu tiên.

### TC-CAT-02 — Thêm danh mục hợp lệ

**Thao tác:**

1. Nhập `Đồ uống`.
2. Nhấn nút dấu cộng hoặc nút Done trên bàn phím.

**Kết quả mong đợi:**

- Hiển thị thông báo thành công.
- Danh mục `Đồ uống` xuất hiện trong danh sách.
- Số lượng hiển thị là `0 sản phẩm`.
- Ô nhập được xóa trắng.

### TC-CAT-02A — Thêm danh mục có ảnh từ thư viện

**Thao tác:**

1. Nhấn ô **Ảnh** cạnh tên danh mục.
2. Chọn **Chọn từ thư viện** và chọn một ảnh.
3. Nhập tên danh mục rồi nhấn nút thêm.
4. Chuyển sang tab **Bán hàng**.

**Kết quả mong đợi:**

- Ảnh xem trước hiển thị trước khi lưu.
- Danh mục được tạo với đúng ảnh đã chọn.
- Ảnh hiển thị trong tab **Danh mục** và trên thẻ danh mục ở tab **Bán hàng**.
- Ảnh vẫn còn sau khi đóng và mở lại ứng dụng.

### TC-CAT-02B — Chụp ảnh cho danh mục

**Thao tác:**

1. Nhấn ô **Ảnh**.
2. Chọn **Chụp ảnh** và cấp quyền camera.
3. Chụp, xác nhận ảnh rồi lưu danh mục.

**Kết quả mong đợi:**

- Camera mở thành công.
- Ảnh chụp được hiển thị và lưu đúng.
- Nếu từ chối quyền, ứng dụng hiển thị cảnh báo và không bị văng.

### TC-CAT-03 — Không cho phép tên rỗng

**Thao tác:**

1. Để trống hoặc chỉ nhập khoảng trắng.
2. Nhấn nút thêm.

**Kết quả mong đợi:**

- Hiển thị cảnh báo yêu cầu nhập tên.
- Không tạo bản ghi mới.

### TC-CAT-04 — Đổi tên danh mục

**Thao tác:**

1. Nhấn icon sửa của `Đồ uống`.
2. Đổi thành `Nước giải khát`.
3. Nhấn **Lưu**.

**Kết quả mong đợi:**

- Modal đóng.
- Danh sách hiển thị tên mới.
- Các sản phẩm thuộc danh mục vẫn được giữ nguyên.

### TC-CAT-04A — Thay hoặc xóa ảnh danh mục

**Thao tác:**

1. Nhấn icon sửa của một danh mục có ảnh.
2. Nhấn vào ảnh và chọn một ảnh khác, sau đó lưu.
3. Mở lại modal chỉnh sửa, chọn **Xóa ảnh** rồi lưu.

**Kết quả mong đợi:**

- Ảnh mới thay thế ảnh cũ ở mọi màn hình.
- Sau khi xóa ảnh, danh mục hiển thị icon mặc định.
- Tên và sản phẩm trong danh mục không bị thay đổi.

### TC-CAT-05 — Xóa danh mục đang trống

**Thao tác:**

1. Tạo một danh mục không có sản phẩm.
2. Nhấn icon xóa.
3. Xác nhận xóa.

**Kết quả mong đợi:**

- Danh mục biến mất khỏi danh sách.
- Không ảnh hưởng đến các danh mục khác.

### TC-CAT-06 — Xóa danh mục đang có sản phẩm

**Thao tác:**

1. Chọn xóa danh mục đang có ít nhất một sản phẩm.
2. Đọc cảnh báo và xác nhận.
3. Mở tab **Sản phẩm**.

**Kết quả mong đợi:**

- Cảnh báo nêu đúng số sản phẩm bị ảnh hưởng.
- Sản phẩm không bị xóa.
- Sản phẩm chuyển sang trạng thái `Chưa phân loại`.

## 4. Sản phẩm

### TC-PRO-01 — Thêm sản phẩm hợp lệ

**Điều kiện:** Đã có ít nhất một danh mục.

**Thao tác:**

1. Mở tab **Sản phẩm** và nhấn nút `+`.
2. Nhập tên `Cà phê sữa`.
3. Nhập giá nhập `12.000`.
4. Nhập giá bán `20.000`.
5. Nhập tồn kho `10`.
6. Chọn danh mục.
7. Nhấn **Lưu thông tin**.

**Kết quả mong đợi:**

- Hiển thị thông báo thành công.
- Quay lại danh sách sản phẩm.
- Sản phẩm hiển thị đúng tên, giá, danh mục và tồn kho.
- Số sản phẩm của danh mục tăng thêm 1.

### TC-PRO-02 — Kiểm tra dữ liệu bắt buộc

**Thao tác:**

1. Mở màn hình thêm sản phẩm.
2. Không nhập dữ liệu hoặc bỏ trống lần lượt từng trường.
3. Nhấn **Lưu thông tin**.

**Kết quả mong đợi:**

- Hiển thị thông báo yêu cầu nhập đủ thông tin.
- Không tạo sản phẩm lỗi.

### TC-PRO-03 — Kiểm tra giá bán và giá nhập

**Thao tác:**

1. Nhập giá nhập lớn hơn giá bán.
2. Nhấn lưu.

**Kết quả mong đợi đề xuất:**

- Ứng dụng nên cảnh báo giao dịch có lợi nhuận âm.

> Nếu ứng dụng vẫn cho lưu mà không cảnh báo, ghi nhận đây là hạng mục cần tối ưu.

### TC-PRO-04 — Chọn ảnh từ thư viện

**Thao tác:**

1. Mở màn hình thêm hoặc sửa sản phẩm.
2. Chạm khu vực ảnh.
3. Chọn ảnh từ thư viện và cấp quyền khi được hỏi.
4. Lưu sản phẩm.
5. Đóng và mở lại ứng dụng.

**Kết quả mong đợi:**

- Ảnh xem trước hiển thị đúng.
- Ảnh vẫn còn sau khi khởi động lại ứng dụng.
- Ảnh không bị méo.

### TC-PRO-05 — Chụp ảnh sản phẩm

**Thao tác:**

1. Chạm khu vực ảnh.
2. Chọn chụp ảnh và cấp quyền camera.
3. Chụp, xác nhận và lưu sản phẩm.

**Kết quả mong đợi:**

- Camera mở thành công.
- Ảnh chụp được hiển thị và lưu lâu dài.

### TC-PRO-06 — Từ chối quyền ảnh/camera

**Thao tác:**

1. Từ chối quyền camera hoặc thư viện.
2. Thử chọn ảnh.

**Kết quả mong đợi:**

- Ứng dụng không bị văng.
- Hiển thị thông báo phù hợp.
- Người dùng vẫn có thể quay lại form.

### TC-PRO-07 — Tìm kiếm sản phẩm

**Thao tác:**

1. Nhập một phần tên sản phẩm vào ô tìm kiếm.
2. Nhấn nút xóa từ khóa.

**Kết quả mong đợi:**

- Danh sách lọc đúng theo tên.
- Xóa từ khóa sẽ hiển thị lại toàn bộ sản phẩm.
- Tìm từ khóa không tồn tại hiển thị trạng thái trống.

### TC-PRO-08 — Bộ lọc danh mục và sắp hết hàng

**Thao tác:**

1. Chọn một danh mục.
2. Bật bộ lọc **Sắp hết hàng**.
3. Tắt bộ lọc và chọn **Tất cả**.

**Kết quả mong đợi:**

- Chỉ sản phẩm đúng danh mục được hiển thị.
- Bộ lọc sắp hết hàng chỉ hiện sản phẩm đã chạm ngưỡng cảnh báo riêng.
- Các chip đang chọn có trạng thái màu rõ ràng.

### TC-PRO-08A — Cảnh báo tồn kho theo ngưỡng riêng

**Thao tác:**

1. Sửa sản phẩm A: tồn kho `8`, ngưỡng cảnh báo `10`.
2. Sửa sản phẩm B: tồn kho `8`, ngưỡng cảnh báo `5`.
3. Quay lại danh sách và bật **Sắp hết hàng**.

**Kết quả mong đợi:**

- Banner cảnh báo xuất hiện và hiển thị đúng số sản phẩm.
- Sản phẩm A xuất hiện trong bộ lọc sắp hết.
- Sản phẩm B không xuất hiện.
- Sản phẩm tồn kho `0` luôn được tính là cần nhập thêm.

### TC-PRO-09 — Sửa sản phẩm

**Thao tác:**

1. Chạm vào một sản phẩm.
2. Nhấn **Chỉnh sửa**.
3. Thay đổi giá bán và tồn kho.
4. Lưu.

**Kết quả mong đợi:**

- Chi tiết sản phẩm hiển thị dữ liệu mới.
- Dữ liệu vẫn đúng sau khi đóng và mở lại app.

### TC-PRO-10 — Xóa sản phẩm

**Thao tác:**

1. Mở chi tiết sản phẩm.
2. Nhấn **Xóa**.
3. Hủy xác nhận lần đầu.
4. Thực hiện lại và xác nhận xóa.

**Kết quả mong đợi:**

- Lần đầu sản phẩm vẫn còn.
- Sau khi xác nhận, sản phẩm biến mất.
- Ảnh đã lưu của sản phẩm được xóa.
- Lịch sử hóa đơn cũ không bị mất.

### TC-PRO-11 — Thêm và sửa giá theo size

**Thao tác:**

1. Tạo sản phẩm `Trà đào`, giá mặc định `20.000`.
2. Nhập size S `20.000`, M `25.000`, L `30.000`.
3. Lưu và mở lại chi tiết.
4. Sửa giá size M thành `27.000`, xóa trắng giá size L rồi lưu.

**Kết quả mong đợi:**

- Chi tiết lần đầu hiển thị đúng ba size và giá.
- Sau khi sửa, size M hiển thị `27.000đ`.
- Size L không còn xuất hiện.
- Giá mặc định và dữ liệu khác không bị thay đổi.

### TC-PRO-12 — Sản phẩm không sử dụng size

**Thao tác:**

1. Tạo sản phẩm mới và để trống cả ba giá size.
2. Lưu rồi mở sản phẩm tại trang bán hàng.

**Kết quả mong đợi:**

- Sản phẩm lưu bình thường.
- Khi chạm sản phẩm, ứng dụng thêm thẳng vào giỏ và không hỏi size.

## 5. Bán hàng

### TC-POS-01 — Hiển thị danh mục và sản phẩm bán chạy

**Thao tác:** Mở tab **Bán hàng**.

**Kết quả mong đợi:**

- Hiển thị thanh tìm kiếm, khu vực bán chạy và danh mục.
- Khi chưa có dữ liệu, trạng thái trống hiển thị đúng.
- Chạm danh mục sẽ mở danh sách sản phẩm của danh mục đó.

### TC-POS-02 — Thêm sản phẩm vào giỏ

**Thao tác:**

1. Chạm một sản phẩm còn hàng.
2. Chạm lại sản phẩm đó.

**Kết quả mong đợi:**

- Giỏ hàng xuất hiện.
- Số lượng sản phẩm tăng thành 2.
- Số món và tổng tiền được tính đúng.

### TC-POS-03 — Tăng giảm số lượng trong giỏ

**Thao tác:**

1. Nhấn `+` để tăng số lượng.
2. Nhấn `−` đến khi số lượng bằng 0.

**Kết quả mong đợi:**

- Không thể tăng vượt quá tồn kho.
- Tổng tiền cập nhật ngay.
- Khi giảm về 0, sản phẩm được xóa khỏi giỏ.
- Khi giỏ trống, khu vực giỏ hàng biến mất.

### TC-POS-04 — Không bán sản phẩm hết hàng

**Điều kiện:** Có sản phẩm tồn kho bằng 0.

**Thao tác:** Chạm sản phẩm hết hàng.

**Kết quả mong đợi:**

- Sản phẩm có trạng thái `Hết hàng`.
- Hiển thị cảnh báo.
- Sản phẩm không được thêm vào giỏ.

### TC-POS-05 — Tìm kiếm tại màn hình bán hàng

**Thao tác:**

1. Nhập một phần tên sản phẩm.
2. Chọn sản phẩm từ kết quả.
3. Xóa từ khóa.

**Kết quả mong đợi:**

- Kết quả tìm kiếm đúng.
- Sản phẩm được thêm vào giỏ.
- Sau khi xóa từ khóa, màn hình quay lại danh mục và bán chạy.

### TC-POS-06 — Thanh toán tiền mặt

**Thao tác:**

1. Thêm nhiều sản phẩm vào giỏ.
2. Nhấn **Thanh toán**.
3. Chọn **Tiền mặt**.
4. Kiểm tra tổng tiền và nhấn **Hoàn tất**.

**Kết quả mong đợi:**

- Modal hiển thị đúng từng sản phẩm, số lượng và tổng tiền.
- Hóa đơn được lưu thành công.
- Giỏ hàng được xóa.
- Tồn kho từng sản phẩm giảm đúng số lượng đã bán.

### TC-POS-07 — Thanh toán chuyển khoản

**Thao tác:**

1. Tạo đơn mới.
2. Chọn **Chuyển khoản**.
3. Hoàn tất thanh toán.

**Kết quả mong đợi:**

- Hóa đơn lưu phương thức thanh toán là `Chuyển khoản`.
- Lịch sử đơn hàng hiển thị đúng phương thức.

### TC-POS-08 — Hủy modal thanh toán

**Thao tác:**

1. Mở modal thanh toán.
2. Nhấn **Hủy**.

**Kết quả mong đợi:**

- Modal đóng.
- Giỏ hàng và số lượng sản phẩm vẫn được giữ nguyên.
- Chưa tạo hóa đơn và chưa trừ tồn kho.

### TC-POS-09 — Chọn nhiều size của cùng sản phẩm

**Điều kiện:** Sản phẩm có size S/M/L và tồn kho `3`.

**Thao tác:**

1. Chạm sản phẩm và chọn size S.
2. Chạm lại, chọn size M.
3. Tăng tổng số lượng của cả hai size lên `3`.
4. Thử tăng thêm một sản phẩm.

**Kết quả mong đợi:**

- Mỗi lần chạm đều mở bảng chọn size.
- Size S và M là hai dòng riêng trong giỏ, đúng đơn giá.
- Tổng tiền cộng đúng theo từng size.
- Không thể tăng tổng số lượng các size vượt tồn kho `3`.

### TC-POS-10 — Lưu tên và số điện thoại người mua

**Thao tác:**

1. Tạo đơn và mở xác nhận thanh toán.
2. Nhập tên `Nguyễn An`, SĐT `0901234567`.
3. Mở bàn phím ở từng ô và cuộn giao diện.
4. Hoàn tất đơn.

**Kết quả mong đợi:**

- Bàn phím không che ô nhập hoặc nút hoàn tất.
- Đơn lưu thành công.
- Tên và SĐT xuất hiện trong danh sách/chi tiết đơn hàng.
- Thông tin khách được xóa trắng khi tạo đơn tiếp theo.

### TC-POS-11 — Thanh toán không nhập người mua

**Thao tác:** Để trống tên và SĐT rồi hoàn tất đơn.

**Kết quả mong đợi:**

- Đơn vẫn được lưu bình thường.
- Không xuất hiện dòng thông tin khách bị trống trong lịch sử.

### TC-POS-12 — Gợi ý hôm nay tự chuyển động

**Điều kiện:** Có ít nhất ba sản phẩm trong khu vực gợi ý.

**Thao tác:**

1. Mở trang bán hàng và không thao tác trong khoảng 10 giây.
2. Quan sát danh sách gợi ý.
3. Vuốt danh sách bằng tay.

**Kết quả mong đợi:**

- Danh sách tự chuyển lần lượt sang phải rồi quay ngược lại.
- Hiệu ứng mượt, không nhảy khỏi danh sách hoặc gây văng app.
- Người dùng vẫn vuốt và chọn sản phẩm bình thường.

## 6. Đơn hàng

### TC-ORD-01 — Hiển thị hóa đơn vừa tạo

**Thao tác:**

1. Hoàn tất một đơn hàng.
2. Mở tab **Đơn hàng**.

**Kết quả mong đợi:**

- Đơn mới nằm trên cùng.
- Mã đơn, thời gian, số tiền, phương thức và trạng thái đều đúng.

### TC-ORD-02 — Lọc hóa đơn theo thời gian

**Thao tác:**

1. Chọn lần lượt **Tất cả**, **Hôm nay**, **7 ngày**, **Tháng này**.

**Kết quả mong đợi:**

- Danh sách thay đổi đúng theo khoảng thời gian.
- Tab lọc đang chọn có trạng thái rõ ràng.
- Số hóa đơn trên tiêu đề khớp với danh sách.

### TC-ORD-03 — Xem chi tiết hóa đơn

**Thao tác:** Chạm vào một hóa đơn.

**Kết quả mong đợi:**

- Hiển thị đúng sản phẩm, đơn giá, số lượng và thành tiền.
- Tổng tiền chi tiết bằng tổng tiền ngoài danh sách.
- Lợi nhuận được tính bằng `(giá bán - giá nhập) × số lượng`.

### TC-ORD-04 — Hủy đơn hàng

**Thao tác:**

1. Mở một đơn thành công.
2. Nhấn **Hủy đơn hàng**.
3. Xác nhận.

**Kết quả mong đợi:**

- Trạng thái hóa đơn chuyển thành `Đã hủy`.
- Tồn kho được hoàn lại đúng số lượng.
- Doanh thu và lợi nhuận không còn tính đơn đã hủy.
- Không thể hủy lại cùng một đơn.

### TC-ORD-05 — Lịch sử giữ đúng size và người mua

**Thao tác:** Mở chi tiết đơn có nhiều size và có thông tin khách.

**Kết quả mong đợi:**

- Tên sản phẩm có hậu tố `Size S/M/L` đúng lựa chọn lúc bán.
- Đơn giá từng size đúng.
- Tên và SĐT người mua đúng với dữ liệu đã nhập.

## 7. Báo cáo

### TC-REP-01 — Trạng thái chưa có dữ liệu

**Điều kiện:** Chưa có đơn thành công.

**Thao tác:** Mở tab **Báo cáo**.

**Kết quả mong đợi:**

- Hiển thị trạng thái chưa có dữ liệu.
- Không bị lỗi biểu đồ hoặc màn hình trắng.

### TC-REP-02 — Tổng hợp số liệu

**Điều kiện:** Có ít nhất hai đơn thành công với dữ liệu đã biết.

**Thao tác:** Mở tab **Báo cáo**.

**Kết quả mong đợi:**

- Tổng doanh thu bằng tổng tiền của các đơn thành công.
- Tổng lợi nhuận được tính đúng.
- Số đơn không bao gồm đơn đã hủy.
- Trung bình/đơn bằng tổng doanh thu chia số đơn.

### TC-REP-03 — Chuyển kỳ báo cáo

**Thao tác:**

1. Chọn lần lượt **Ngày**, **Tuần**, **Tháng**, **Năm**.

**Kết quả mong đợi:**

- Dữ liệu và nhãn biểu đồ thay đổi theo kỳ.
- Không bị nhân đôi số liệu khi chuyển nhanh.
- Ứng dụng không bị treo.

### TC-REP-04 — Chuyển doanh thu và lợi nhuận

**Thao tác:**

1. Chọn **Doanh thu**.
2. Ghi nhận biểu đồ.
3. Chọn **Lợi nhuận**.

**Kết quả mong đợi:**

- Dữ liệu và màu biểu đồ thay đổi.
- Thẻ thống kê phía trên không bị thay đổi sai.

### TC-REP-05 — Kiểm tra biểu đồ trên nhiều kích thước

**Thao tác:**

1. Kiểm tra trên điện thoại nhỏ.
2. Xoay màn hình nếu thiết bị cho phép.
3. Kiểm tra trên tablet nếu có.

**Kết quả mong đợi:**

- Biểu đồ nằm trong card.
- Không tràn ra ngoài màn hình.
- Nhãn vẫn đọc được hoặc có thể cuộn hợp lý.

## 8. Độ ổn định và dữ liệu

### TC-BACKUP-01 — Xuất bản sao lưu

**Điều kiện:** Có danh mục, sản phẩm có ảnh và ít nhất một đơn hàng.

**Thao tác:**

1. Mở tab **Báo cáo**.
2. Nhấn **Xuất bản sao lưu**.
3. Chọn Google Drive, Zalo hoặc ứng dụng lưu file trên bảng chia sẻ.

**Kết quả mong đợi:**

- Bảng chia sẻ hệ thống xuất hiện.
- Tạo được file `.json`.
- Ứng dụng không mất hoặc thay đổi dữ liệu hiện tại.

### TC-BACKUP-02 — Hủy chọn file khôi phục

**Thao tác:**

1. Nhấn **Khôi phục từ file** và xác nhận.
2. Đóng trình chọn file mà không chọn.

**Kết quả mong đợi:**

- Quay lại ứng dụng bình thường.
- Dữ liệu hiện tại không bị thay đổi.

### TC-BACKUP-03 — Khôi phục đầy đủ dữ liệu và ảnh

**Thao tác:**

1. Xuất một file backup và giữ file đó.
2. Tạo thêm dữ liệu tạm để dễ nhận biết.
3. Chọn **Khôi phục từ file** và nhập file đã xuất ở bước 1.
4. Kiểm tra toàn bộ các tab rồi đóng/mở lại app.

**Kết quả mong đợi:**

- Dữ liệu hiện tại được thay đúng bằng dữ liệu trong file.
- Danh mục, sản phẩm, size, ngưỡng cảnh báo, đơn hàng và khách hàng đều đúng.
- Ảnh danh mục/sản phẩm hiển thị lại.
- Dữ liệu tạm tạo sau lúc backup không còn.
- Dữ liệu vẫn còn sau khi mở lại ứng dụng.

### TC-BACKUP-04 — Từ chối file không hợp lệ

**Thao tác:** Chọn một file JSON không phải do ứng dụng xuất.

**Kết quả mong đợi:**

- Hiển thị thông báo file không hợp lệ.
- Không xóa hoặc thay đổi dữ liệu hiện tại.

### TC-DATA-01 — Dữ liệu tồn tại sau khi khởi động lại

**Thao tác:**

1. Tạo danh mục, sản phẩm và một đơn hàng.
2. Đóng hoàn toàn ứng dụng.
3. Mở lại.

**Kết quả mong đợi:**

- Danh mục, sản phẩm, tồn kho và hóa đơn vẫn còn.
- Báo cáo vẫn khớp dữ liệu.

### TC-DATA-02 — Thao tác nhanh liên tục

**Thao tác:**

1. Chuyển tab liên tục.
2. Tìm kiếm và bật/tắt bộ lọc nhanh.
3. Nhấn tăng/giảm giỏ hàng liên tục.

**Kết quả mong đợi:**

- Không bị văng ứng dụng.
- Không tạo hóa đơn trùng.
- Số lượng và tổng tiền không bị âm hoặc sai.

### TC-DATA-03 — Tên và số liệu dài

**Thao tác:**

1. Tạo sản phẩm có tên dài.
2. Nhập giá trị giá bán lớn.
3. Kiểm tra danh sách, giỏ hàng, hóa đơn và báo cáo.

**Kết quả mong đợi:**

- Tên dài được rút gọn hợp lý.
- Giá tiền không tràn khỏi card.
- Dữ liệu trong database không bị cắt.

## 9. Mẫu báo lỗi

Khi một test case thất bại, ghi lại:

- **Test case:** Ví dụ `TC-NAV-01`.
- **Thiết bị:** Tên máy và kích thước màn hình.
- **Android:** Phiên bản hệ điều hành.
- **Kiểu điều hướng:** Ba nút hoặc cử chỉ.
- **Các bước đã làm:** Ghi đúng thứ tự thao tác.
- **Kết quả thực tế:** Ứng dụng đã hiển thị hoặc phản hồi thế nào.
- **Ảnh/video:** Chụp cả khu vực xảy ra lỗi.
- **Log lỗi:** Sao chép toàn bộ log màu đỏ nếu có.
