export default {
  zaloCallback: {
    title: 'Đăng nhập Zalo',
    backAccountBtn: 'Về tài khoản',
    backHomeBtn: 'Về trang chủ',
    completing: 'Đang hoàn tất đăng nhập với Zalo…',
    cancelledErr: 'Bạn đã hủy hoặc không hoàn tất cấp quyền đăng nhập Zalo.',
    missingCodeErr: 'Thiếu mã xác thực từ Zalo. Vui lòng thử đăng nhập lại.',
    expiredSessionErr: 'Phiên xác thực Zalo không hợp lệ hoặc đã hết hạn. Vui lòng thử đăng nhập lại.',
    loginFailErr: 'Không thể đăng nhập bằng Zalo lúc này.',
    invalidTokenErr: 'Máy chủ không trả về phiên đăng nhập hợp lệ.',
    enteredToast: 'Đã vào tài khoản {name}',
    successToast: 'Đăng nhập Zalo thành công.',
    incompleteErr: 'Chưa hoàn tất được đăng nhập Zalo.'
  },
  qrTrace: {
    loading: 'Đang tải thông tin nguồn gốc…',
    browseTitle: 'Tra cứu nguồn gốc lô hàng Mova Fresh',
    notFoundTitle: 'Không tìm thấy mã QR này',
    browseLead: 'Chọn một lô nguyên liệu mẫu bên dưới để xem nhật ký thu hoạch, kiểm định và chuỗi xe lạnh về kho TP.HCM:',
    notFoundLeadPre: 'Mã',
    notFoundLeadPost: 'chưa có trong hệ thống. Bạn kiểm tra lại nhãn trên hộp hoặc thử một mã mẫu:',
    kicker: 'Truy xuất nguồn gốc',
    lotCodeLabel: 'Mã lô',
    sampleNote: 'Dữ liệu truy xuất minh họa cho lô nguyên liệu mẫu. Trên đơn thật, trang hiện nhật ký trực tiếp do xưởng sơ chế Mova Fresh ghi lúc sơ chế.',
    cook15Title: 'Nấu trong 15 phút',
    multiDishNote: 'Nguyên liệu này dùng cho nhiều món. Công thức nằm trong thực đơn tuần của bạn.',
    minutesPill: '{minutes} phút',
    sauceNote: 'Dùng gói {sauce} trong hộp. Gia vị bếp cơ bản (muối, đường, dầu ăn) bạn có sẵn ở nhà.',
    originTitle: 'Nguồn gốc lô',
    coopLabel: 'Hợp tác xã / trang trại',
    locationLabel: 'Khu vực',
    harvestRiceLabel: 'Ngày thu hoạch',
    harvestOtherLabel: 'Ngày giết mổ',
    notRecorded: 'Chưa ghi',
    processedAtLabel: 'Ngày sơ chế',
    peerValidationsLabel: 'Xác nhận chéo từ nông hộ lân cận',
    peerCountUnit: '{count} lượt',
    nearestTime: 'Gần nhất {time}',
    inspectorLabel: 'Cán bộ Mova Fresh kiểm tra',
    inspectedVal: 'Đã kiểm',
    antibioticTest: 'Test tồn dư kháng sinh: {result}',
    antibioticNeg: 'âm tính (đạt)',
    antibioticMissing: 'chưa có',
    trustScoreLabel: 'Điểm tin cậy',
    trustScoreVal: '{score} trên 100',
    peerExplainNote: 'Các hộ nông dân ở ô đất, chuồng trại lân cận xác nhận chéo nhật ký canh tác, tương tự cách người dùng Waze xác nhận tình trạng đường.',
    tempLogTitle: 'Nhật ký nhiệt',
    tempRangeMid: 'đến',
    withinLimitNote: 'nằm trong ngưỡng {min}°C đến {max}°C',
    overLimitNote: 'vượt ngưỡng {min}°C đến {max}°C',
    noColdChainNote: 'Nguyên liệu này không cần chuỗi lạnh.',
    shareTitle: 'Chia sẻ nhận thưởng',
    shareLeadPre: 'Gửi trang này cho bạn bè và nhận',
    shareLeadPost: 'Fresh Credit.',
    shareBtn: 'Chia sẻ trang này',
    notLoggedInNote: 'Bạn chưa đăng nhập nên chưa nhận được thưởng.',
    loginRewardBtn: 'Đăng nhập để nhận thưởng',
    docTitleBase: 'Truy xuất nguồn gốc | Mova Fresh',
    sharePromptText: 'Mình vừa quét QR trên hộp Mova Fresh: {product} từ {location}. Xem nguồn gốc và công thức 15 phút:',
    copyManual: 'Trình duyệt không cho sao chép tự động. Bạn hãy chép liên kết này: {url}',
    sharedGuestMsg: 'Đã chia sẻ. Đăng nhập để Mova Fresh cộng thưởng vào Fresh Credit.',
    sharedErrMsg: 'Đã chia sẻ. {msg}.',
    sharedRewardMsg: 'Đã chia sẻ. Mova Fresh cộng {amount} vào Fresh Credit (khuyến mãi).'
  },
  terms: {
    breadcrumbAria: 'Đường dẫn trang',
    homeLink: 'Trang chủ',
    breadcrumbCurrent: 'Điều khoản dịch vụ & Giao dịch từ xa',
    badgeOfficial: 'VĂN BẢN PHÁP LÝ CHÍNH THỨC',
    badgeUpdated: 'Cập nhật: 19/11/2026',
    h1: 'Điều khoản sử dụng & Quy chế Giao dịch từ xa',
    subPre: 'Áp dụng cho mọi giao dịch đặt mua Gói Suất ăn trả trước và dịch vụ giao hàng định kỳ trên nền tảng',
    legalBasisTitle: 'Căn cứ pháp lý áp dụng:',
    legalBasisItems: [
      'Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15 về giao dịch trên không gian mạng và dịch vụ cung cấp liên tục.',
      'Nghị định số 52/2024/NĐ-CP của Chính phủ quy định về thanh toán không dùng tiền mặt.',
      'Luật Các tổ chức tín dụng số 32/2024/QH15 và Thông tư số 99/2025/TT-BTC về chế độ kế toán doanh nghiệp.',
      'Nghị định số 254/2026/NĐ-CP quy định về hóa đơn điện tử cho hàng hóa giao định kỳ.'
    ],
    articles: [
      {
        title: 'Điều 1. Định nghĩa và Bản chất dịch vụ',
        paragraphs: [
          '1.1. Mova Fresh là nền tảng cung cấp giải pháp bữa ăn gia đình tiện lợi (Meal-Kit Subscription) do Đầu bếp Mova Fresh tuyển chọn, kết nối trực tiếp nguyên liệu tươi ngon sơ chế sạch từ xưởng sản xuất chuẩn hóa và kho trung chuyển TP.HCM đến căn bếp của khách hàng.',
          '1.2. Mọi nguyên liệu trong hộp meal-kit đều được rửa sạch, sơ chế cắt thái 100%, định lượng gram chuẩn xác theo quy mô gia đình, đóng khay hút chân không kèm Gói xốt Mova Fresh đặc biệt giúp hoàn thành mâm cơm 5 món chuẩn Á Đông trong 15 phút — 1 chảo.',
          '1.3. Quy chế Gói Suất ăn: Dịch vụ được cung cấp theo chu kỳ cam kết tối thiểu 4 tuần (hoặc 13 tuần) nhằm đảm bảo nhà máy lên kế hoạch bao tiêu nông sản tận vườn và tối ưu chuỗi xe lạnh. Hệ thống không bán lẻ từng bữa rời rạc.'
        ]
      },
      {
        title: 'Điều 2. Cơ chế Thanh toán trả trước & Zero COD',
        paragraphs: [
          '2.1. Nguyên tắc Dòng tiền trả trước: Để đảm bảo an toàn vệ sinh thực phẩm và không phát sinh hư hao nông sản, 100% đơn hàng phải được thanh toán trước khi lệnh sản xuất được chuyển giao về xưởng sơ chế Mova Fresh. Mova Fresh áp dụng 100% quy trình Zero COD trả trước minh bạch.',
          '2.2. Phương thức thanh toán hợp lệ:'
        ],
        bullets: [
          { bold: 'Gói Suất ăn trả trước (Fresh Credit):', text: 'Khách hàng mua Gói 4 tuần hoặc 13 tuần cố định với ưu đãi chiết khấu suất ăn. Fresh Credit là điểm suất ăn nội bộ chỉ dùng để đổi suất ăn tại Mova Fresh, không có giá trị rút tiền mặt trực tiếp và không chuyển nhượng cho bên thứ ba (tuân thủ Nghị định 52/2024/NĐ-CP).' },
          { bold: 'Chuyển khoản VietQR:', text: 'Thanh toán trọn gói 4 tuần một lần qua mã QR động kết nối với tài khoản ngân hàng chính thức của Công ty Mova Fresh.' },
          { bold: 'Trừ tiền định kỳ qua Thẻ / Đối tác thanh toán:', text: 'Liên kết cổng thanh toán thẻ quốc tế hoặc đối tác thanh toán đã được cấp phép (MoMo, ZaloPay, VNPAY). Số tiền của từng tuần được tự động trừ trước giờ giao hàng 72 tiếng.' }
        ]
      },
      {
        title: 'Điều 3. Cam kết Dừng gói 1 chạm & Hoàn tiền trong 7 ngày làm việc',
        paragraphs: [
          '3.1. Quyền dừng gói 1 chạm: Tuân thủ Điều 27 Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15, khách hàng có toàn quyền chủ động bấm "Dừng gói" hoặc "Hủy liên kết thẻ / đối tác thanh toán" bất kỳ lúc nào trực tiếp trên giao diện quản lý tài khoản mà không phải chịu bất kỳ thủ tục gây khó khăn nào.',
          '3.2. Cam kết hoàn tiền trong 7 ngày làm việc: Khi khách hàng yêu cầu dừng gói trước khi chu kỳ 4 tuần kết thúc, Mova Fresh cam kết hoàn trả 100% số tiền ăn tương ứng với các bữa ăn chưa giao về đúng tài khoản nguồn trong vòng 7 ngày làm việc kể từ thời điểm tiếp nhận yêu cầu.',
          '3.3. Công thức tất toán ưu đãi: Tiền hoàn lại = Tổng tiền thực trả của gói − (Số bữa đã nhận × Đơn giá bữa ăn niêm yết không ưu đãi). Nếu số tiền còn lại là số dương, Mova Fresh hoàn trả đầy đủ cho khách hàng.'
        ]
      },
      {
        title: 'Điều 4. Hạn chốt đổi món & Tạm hoãn giao hàng',
        paragraphs: [
          '4.1. Giờ chốt sổ nhà máy: Để xưởng sơ chế Mova Fresh kịp sơ chế và điều phối xe lạnh xuyên đêm, thời hạn chốt đổi món, đổi địa chỉ hoặc tạm hoãn chuyến giao là 08:00 sáng ngày D-2 (tức trước 48 tiếng so với ngày giao hàng).',
          '4.2. Chính sách tạm hoãn: Khách hàng được quyền tạm hoãn tối đa 2 tuần trong mỗi chu kỳ 4 tuần. Bữa ăn của tuần tạm hoãn sẽ tự động dời xuống cuối chu kỳ mà không mất ưu đãi hay chịu phạt.'
        ]
      },
      {
        title: 'Điều 5. Minh bạch Thông báo gia hạn & Hóa đơn GTGT',
        paragraphs: [
          '5.1. Cấm âm thầm tự động gia hạn gói lớn: Hệ thống cam kết gửi thông báo (qua Zalo OA / SMS / Email) nhắc nhở trước ít nhất 7 ngày làm việc trước khi chu kỳ 4 tuần kết thúc, công khai thực đơn dự kiến và số tiền chu kỳ mới để khách hàng chủ động quyết định tiếp tục hay dừng lại.',
          '5.2. Xuất hóa đơn điện tử GTGT: Căn cứ Điều 9 Nghị định số 254/2026/NĐ-CP, hóa đơn điện tử GTGT hợp pháp được phát hành tự động cho từng lần giao hàng thực tế và gửi về email đã đăng ký của khách hàng.'
        ]
      },
      {
        title: 'Điều 6. Cam kết Dị ứng Zero-Tolerance & An toàn thực phẩm',
        paragraphs: [
          '6.1. Mova Fresh cam kết lọc cứng 100% các chất gây dị ứng và nguyên liệu kiêng cữ mà khách hàng đã khai báo tại phễu khảo sát.',
          '6.2. 100% thịt, cá, rau củ được sơ chế vô trùng, đóng khay hút chân không và vận chuyển trong thùng cách nhiệt kèm đá gel giữ lạnh chuẩn 0°C – 4°C suốt 6 giờ.'
        ]
      }
    ],
    contactSectionTitle: 'Điều 7. Tiếp nhận khiếu nại & Chăm sóc khách hàng',
    contactIntro: 'Mọi thắc mắc, yêu cầu hỗ trợ hoặc khiếu nại về chất lượng nguyên liệu, quý khách vui lòng liên hệ:',
    companyName: 'Công ty Cổ phần Thực phẩm Sạch Mova Fresh Việt Nam',
    factoryAddr: 'Xưởng sơ chế: Xã Hòa Thắng, TP. Buôn Ma Thuột, Đắk Lắk',
    hubAddr: 'Trung tâm phân phối: Phường Tân Phong, Quận 7, TP. Hồ Chí Minh',
    hotlineLine: 'Hotline hỗ trợ bếp: 1900 8899 (06:00 – 21:00 hàng ngày)',
    zaloOaLine: 'Zalo Official Account: Mova Fresh Official',
    emailLine: 'Email tiếp nhận: hotro@movafresh.vn',
    footerRefundLink: 'Xem Chính sách Hoàn tiền 7 ngày ›',
    footerPlansLink: 'Bắt đầu thiết kế thực đơn ›'
  },
  refund: {
    breadcrumbCurrent: 'Chính sách Giao nhận, Đổi trả & Hoàn tiền 7 ngày',
    badgeGreen: 'CAM KẾT HOÀN TIỀN 7 NGÀY LÀM VIỆC',
    badgeLaw: 'Nghị định 254/2026/NĐ-CP',
    h1: 'Chính sách Giao nhận, Đổi trả & Hoàn tiền',
    sub: 'Cam kết chất lượng chuỗi lạnh 0–4°C, bảo vệ quyền lợi người tiêu dùng và quy trình hoàn trả minh bạch trong 7 ngày làm việc.',
    s1Title: '1. Quy chuẩn Giao nhận & Chuỗi cung ứng lạnh 0–4°C',
    s1p1: '1.1. Quy cách đóng thùng cách nhiệt tiêu chuẩn (BB-THUNG-01): Mỗi kiện hàng meal-kit của Mova Fresh được đóng gói bằng bộ thùng carton sóng 3 lớp chịu lực, lót túi xốp bạc cách nhiệt và đá gel sinh học giữ lạnh sâu, đảm bảo nhiệt độ ổn định trong ngưỡng 0°C đến 4°C liên tục suốt 6 giờ kể từ khi xuất kho trung chuyển TP.HCM.',
    s1p2: '1.2. Linh hoạt khi khách hàng vắng nhà: Trường hợp quý khách không có mặt trực tiếp tại thời điểm giao hàng, shipper sẽ làm theo hướng dẫn giao lạnh đã chọn (gửi lễ tân/bảo vệ chung cư hoặc giao tại cửa căn hộ), chụp ảnh hiện trường rõ nét để quý khách hoàn toàn yên tâm. Nhờ thùng cách nhiệt 6 giờ, nguyên liệu vẫn giữ trọn độ tươi sống.',
    s1p3: '1.3. Khung giờ xanh & Tần suất giao hàng: Mova Fresh khuyến khích giao hàng vào Khung giờ xanh (06:00 – 08:00 sáng) với ưu đãi giảm ngay 15.000đ để né kẹt xe, xe lạnh di chuyển nhanh nhất đến bếp của bạn. Gói mới được giao 1 lần/tuần.',
    s2Title: '2. Chính sách Đổi trả & Đền bù sự cố chất lượng',
    s2p1Intro: '2.1. Trường hợp được đổi trả / đền bù 100%:',
    s2Bullets: [
      'Khay nguyên liệu bị rách màng niêm phong, xì túi hút chân không khi vận chuyển.',
      'Rau củ bị dập nát, thịt cá không đạt độ tươi hoặc có mùi khác lạ.',
      'Giao thiếu món, giao sai món so với thực đơn đã chốt của tuần.',
      'Giao chậm trễ quá khung giờ cam kết mà không báo trước gây ảnh hưởng đến bữa ăn gia đình.'
    ],
    s2p2: '2.2. Quy trình xử lý siêu tốc trong 2 giờ: Quý khách chỉ cần chụp ảnh khay nguyên liệu gặp sự cố và gửi qua Zalo OA hoặc Hotline 1900 8899 trong vòng 24 giờ kể từ lúc nhận hàng. Mova Fresh sẽ áp dụng một trong hai phương án theo nguyện vọng của quý khách:',
    s2Options: [
      { bold: 'Phương án 1 (Giao bù khẩn cấp):', text: 'Shipper giao bù nguyên liệu tươi mới trong vòng 2–3 giờ nội thành TP.HCM.' },
      { bold: 'Phương án 2 (Bồi hoàn điểm bữa ăn):', text: 'Hoàn ngay 100% giá trị bữa ăn đó vào tài khoản Fresh Credit kèm voucher ưu đãi cho chuyến giao tiếp theo.' }
    ],
    s3Title: '3. Cam kết Hoàn tiền trong 7 ngày làm việc khi Dừng gói',
    s3p1: '3.1. Quyền dừng gói bất kỳ lúc nào: Mova Fresh cam kết không có điều khoản trói buộc hay phạt hủy ngang. Quý khách có quyền chủ động bấm "Dừng gói 1 chạm" ngay tại trang tài khoản.',
    s3p2: '3.2. Thời hạn hoàn tiền: Số tiền tương ứng với các bữa ăn chưa sản xuất, chưa giao sẽ được chuyển khoản hoàn trả 100% về tài khoản ngân hàng hoặc phương thức thanh toán nguồn của quý khách trong vòng 7 ngày làm việc (không tính Thứ Bảy, Chủ Nhật và ngày lễ theo luật định).',
    s3p3Intro: '3.3. Công thức tính tiền hoàn trả minh bạch:',
    calcFormula: 'Số tiền hoàn trả = Tổng tiền thực nạp của gói − (Số bữa đã nhận × Đơn giá bữa ăn không ưu đãi)',
    calcExample: '*Ví dụ: Quý khách mua Gói 4 tuần gồm 20 bữa với giá ưu đãi 2.200.000đ (đơn giá niêm yết 130.000đ/bữa). Sau khi nhận 5 bữa, quý khách dừng gói. Số tiền hoàn lại là: 2.200.000đ − (5 × 130.000đ) = 1.550.000đ, chuyển khoản đủ trong 7 ngày làm việc.',
    s4Title: '4. Quy định Hóa đơn điện tử GTGT từng lần giao (NĐ 254/2026)',
    s4p1: '4.1. Căn cứ pháp lý: Theo quy định tại Điều 9 khoản 1, khoản 3 Nghị định số 254/2026/NĐ-CP của Chính phủ, suất ăn là hàng hóa thực phẩm giao định kỳ nhiều lần, doanh nghiệp có trách nhiệm xuất hóa đơn điện tử cho từng lần giao hàng thực tế.',
    s4p2: '4.2. Hệ thống Mova Fresh cấu hình tự động lập hóa đơn GTGT điện tử khi shipper xác nhận giao hàng thành công. Khách hàng cá nhân hoặc doanh nghiệp có thể tra cứu và tải hóa đơn trực tiếp tại tab Quản lý đơn hàng hoặc qua email.',
    s5Title: '5. Kênh tiếp nhận và hỗ trợ hoàn tiền',
    deptTitle: 'Bộ phận Dịch vụ Khách hàng & Đối soát Tài chính Mova Fresh',
    hotline: 'Hotline xử lý đổi trả & hoàn tiền: 1900 8899 (Nhánh 1)',
    zalo: 'Hỗ trợ Zalo Official: Mova Fresh Official (tìm kiếm trên Zalo)',
    email: 'Email kế toán: ketoan@movafresh.vn',
    hours: 'Thời gian làm việc: 06:00 – 21:00 (tất cả các ngày trong tuần)',
    footerTermsLink: 'Xem Điều khoản dịch vụ ›',
    footerFaqLink: 'Xem Trung tâm Hỏi đáp (FAQs) ›'
  },
  privacy: {
    breadcrumbCurrent: 'Chính sách Bảo mật Thông tin',
    badgeGreen: 'BẢO VỆ DỮ LIỆU CÁ NHÂN',
    badgeLaw: 'Nghị định 13/2023/NĐ-CP',
    h1: 'Chính sách Bảo mật Thông tin Khách hàng',
    sub: 'Mova Fresh cam kết bảo vệ tuyệt đối dữ liệu cá nhân, quyền riêng tư và thông tin khẩu vị của bạn và gia đình.',
    s1Title: '1. Mục đích thu thập dữ liệu cá nhân',
    s1Intro: 'Chúng tôi chỉ thu thập các trường thông tin tối thiểu cần thiết để phục vụ trải nghiệm nấu nướng và giao nhận:',
    s1Bullets: [
      { bold: 'Số điện thoại:', text: 'Dùng để gửi mã xác thực OTP bảo mật khi tạo đơn, thông báo trạng thái đơn hàng và để shipper liên hệ giao hàng tận nơi.' },
      { bold: 'Địa chỉ nhận hàng:', text: 'Điều phối tuyến xe lạnh giao hàng nhanh chóng trong khung giờ yêu cầu.' },
      { bold: 'Khẩu vị, kiêng cữ & dị ứng:', text: 'Tùy biến thực đơn, kích hoạt cơ chế lọc cứng 100% món ăn chứa chất dị ứng đảm bảo an toàn sức khỏe cho gia đình bạn.' },
      { bold: 'Email (nếu đăng ký):', text: 'Gửi hóa đơn điện tử GTGT hợp pháp và bản tin công thức nấu ăn Đầu bếp Mova Fresh (+15.000đ điểm bữa ăn).' }
    ],
    s2Title: '2. Nguyên tắc Che giấu thông tin nhận diện (PII Masking)',
    s2p1: '2.1. Bảo vệ dữ liệu trong nội bộ xưởng sản xuất: Tại xưởng sơ chế Mova Fresh và hệ thống vận hành nội bộ, công nhân và quản đốc chỉ nhìn thấy bảng tổng hợp định mức nguyên liệu thô và mã suất ăn. Tên họ, số điện thoại và địa chỉ nhà của khách hàng được ẩn 100% khỏi màn hình xưởng.',
    s2p2: '2.2. Giao diện Shipper chặng cuối: Shipper chỉ thấy địa chỉ giao hàng và số điện thoại được che một phần (Ví dụ: 0987***321), không thể xem số dư tài khoản hay lịch sử chi tiêu của quý khách.',
    s3Title: '3. Cam kết Không chia sẻ dữ liệu trái phép',
    s3p1: '3.1. Mova Fresh tuyệt đối không bán, không cho thuê, không chia sẻ thông tin cá nhân của khách hàng cho bất kỳ tổ chức hay bên thứ ba nào vì mục đích quảng cáo hoặc thương mại.',
    s3p2: '3.2. Dữ liệu chỉ được cung cấp cho các đối tác hạ tầng thiết yếu (cổng thanh toán thẻ, ngân hàng VietQR, hệ thống máy chủ chứng thực bảo mật) trong phạm vi tối thiểu để xử lý giao dịch.',
    s4Title: '4. Quyền của Chủ thể dữ liệu (Quyền của Khách hàng)',
    s4Intro: 'Căn cứ Nghị định 13/2023/NĐ-CP về Bảo vệ dữ liệu cá nhân, quý khách có toàn bộ các quyền sau:',
    s4Bullets: [
      { bold: 'Quyền xem và chỉnh sửa:', text: 'Tự do cập nhật số điện thoại, địa chỉ nhận hàng và danh mục khẩu vị bất kỳ lúc nào tại trang Quản lý tài khoản.' },
      { bold: 'Quyền từ chối nhận tin quảng cáo (Opt-out):', text: 'Bấm hủy nhận bản tin công thức qua link ở chân mỗi email hoặc tắt thông báo Zalo với 1 thao tác.' },
      { bold: 'Quyền yêu cầu xóa hoặc ẩn danh hóa dữ liệu:', text: 'Quý khách có quyền yêu cầu xóa toàn bộ lịch sử tài khoản, thông tin liên hệ khỏi hệ thống cơ sở dữ liệu của Mova Fresh khi ngừng sử dụng dịch vụ.' }
    ],
    s5Title: '5. Lưu trữ và Bảo mật kỹ thuật',
    s5p1: 'Mọi dữ liệu truyền tải giữa thiết bị của quý khách và hệ thống Mova Fresh được mã hóa theo tiêu chuẩn an toàn cao nhất (SSL/TLS 256-bit). Hệ thống kiểm soát truy cập phân quyền nghiêm ngặt theo vai trò với khóa bảo mật riêng biệt.',
    s6Title: '6. Liên hệ Bộ phận Bảo vệ dữ liệu (DPO)',
    dpoTitle: 'Phòng An ninh Thông tin & Pháp chế — Mova Fresh Việt Nam',
    dpoEmail: 'Email tiếp nhận yêu cầu dữ liệu: privacy@movafresh.vn',
    dpoHotline: 'Hotline: 1900 8899 (Hỗ trợ 06:00 – 21:00)',
    dpoSla: 'Thời hạn phản hồi và giải quyết yêu cầu xóa dữ liệu: Trong vòng 72 giờ làm việc.',
    footerTermsLink: 'Xem Điều khoản sử dụng ›',
    footerFaqLink: 'Xem Trung tâm Hỏi đáp ›'
  },
  faq: {
    breadcrumbCurrent: 'Trung tâm Hỏi đáp (FAQs)',
    badge: 'TRUNG TÂM TRỢ GIÚP & HỎI ĐÁP',
    h1: 'Câu hỏi thường gặp tại Mova Fresh',
    lead: 'Tìm kiếm nhanh câu trả lời về thực đơn Đầu bếp Mova Fresh, nguồn nguyên liệu tươi sạch, chính sách gói suất ăn và hoàn tiền minh bạch trong 7 ngày.',
    searchPlaceholder: 'Tìm theo từ khóa: đổi món, hoàn tiền, dị ứng, giờ giao, hóa đơn, xốt...',
    emptyPre: 'Không tìm thấy câu hỏi nào phù hợp với từ khóa',
    viewAllBtn: 'Xem tất cả câu hỏi',
    supportTitle: 'Vẫn còn câu hỏi cần giải đáp?',
    supportDesc: 'Đội ngũ Đầu bếp và Chăm sóc khách hàng Mova Fresh sẵn sàng hỗ trợ bạn từ 06:00 đến 21:00 hàng ngày.',
    callBtn: 'Gọi 1900 8899',
    zaloBtn: 'Chat Zalo Official',
    groups: {
      all: 'Tất cả chủ đề',
      menu: 'Thực đơn & Đầu bếp Mova Fresh',
      food: 'Nguyên liệu sạch & Chuỗi lạnh',
      payment: 'Gói Suất ăn & Thanh toán',
      delivery: 'Giao nhận, Hóa đơn & Hoàn tiền'
    },
    items: [
      {
        id: 'm1',
        groupId: 'menu',
        q: 'Cam kết "Nấu trong 15 phút — Chỉ 1 chảo" được thực hiện như thế nào?',
        a: 'Toàn bộ nguyên liệu thịt cá, rau củ đã được các đầu bếp Mova Fresh sơ chế sạch sẽ 100%, thái sẵn vừa ăn và đóng chân không vô trùng. Cùng với Gói xốt Mova Fresh đặc biệt định lượng chuẩn xác từng gram, bạn chỉ cần mở túi trút vào chảo nóng, đảo chín trong 10–12 phút là xong mâm cơm 5 món chuẩn Á Đông mà không cần dao thớt hay nêm nếm phức tạp.'
      },
      {
        id: 'm2',
        groupId: 'menu',
        q: 'Tôi có thể đổi món trong thực đơn tuần được không? Khi nào hết hạn đổi?',
        a: 'Có, bạn hoàn toàn có thể đổi từng món trong thực đơn. Khi bấm nút "Đổi", hệ thống sẽ gợi ý 3–4 món khác hẳn nguồn đạm (bò ↔ gà ↔ heo ↔ cá biển) hoặc mở toàn bộ thực đơn nhà máy để bạn lựa chọn. Thời hạn đổi món là trước 08:00 sáng ngày D-2 (giờ chốt sổ xưởng sơ chế Mova Fresh).'
      },
      {
        id: 'm3',
        groupId: 'menu',
        q: 'Gia đình tôi có người kiêng ăn cay và kiêng hải sản thì Mova Fresh xử lý thế nào?',
        a: 'Mova Fresh áp dụng cam kết Zero-Tolerance (Lọc cứng 100%). Ngay khi bạn chọn kiêng cay hoặc kiêng hải sản tại phễu khảo sát, Đầu bếp Mova Fresh sẽ loại trừ tuyệt đối mọi món ăn chứa nguyên liệu này. Nếu nhà có trẻ nhỏ, hệ thống tự động ưu tiên món ngọt mềm thanh dịu.'
      },
      {
        id: 'm4',
        groupId: 'menu',
        q: 'Tôi có cần chuẩn bị thêm gia vị hay dụng cụ gì ở nhà không?',
        a: 'Bạn chỉ cần chuẩn bị gia vị cơ bản có sẵn trong mọi căn bếp Việt: 1–2 muỗng dầu ăn, muối, nước mắm cơ bản và nước lọc cùng 1 chảo chống dính sâu lòng. Nhà máy không đóng gói gia vị thông thường để tránh rác thải bao bì và rách vỡ dung dịch.'
      },
      {
        id: 'f1',
        groupId: 'food',
        q: 'Nguồn gốc xuất xứ nguyên liệu của Mova Fresh từ đâu?',
        a: '100% món ăn tại Mova Fresh được tuyển chọn từ nông trại liên kết đạt chuẩn và nhà cung cấp uy tín: Thịt heo thảo mộc chuẩn sạch, Thăn bò nạc, Gà thả vườn, Bông cải xanh baby VietGAP, Cá bớp biển Vũng Tàu, Gạo ST25 hữu cơ Sóc Trăng và Vải thiều IQF. Mỗi hộp cơm đều có mã QR để quét tra cứu nhật ký lô hàng.'
      },
      {
        id: 'f2',
        groupId: 'food',
        q: 'Tại sao tráng miệng lại dùng Vải thiều cấp đông IQF thay vì Bơ sáp 034?',
        a: 'Bơ sáp 034 đòi hỏi phải gọt vỏ, xay sinh tố và rửa cối lích kích, đi ngược lại tiêu chí 15 phút. Vải thiều cấp đông nhanh IQF tách hạt ứng dụng công nghệ làm lạnh tức thì -40°C, giữ trọn 95% vitamin. Khi ăn chỉ cần quay lò vi sóng 1 phút là tươi rói, ngọt mát tự nhiên.'
      },
      {
        id: 'f3',
        groupId: 'food',
        q: 'Thực phẩm được bảo quản như thế nào trong suốt chuyến xe xuyên đêm?',
        a: 'Xe lạnh chuyên dụng xuất phát từ xưởng sơ chế Mova Fresh lúc 18:00 và có mặt tại kho trung chuyển TP.HCM lúc sáng sớm. Hàng được đóng trong Bộ thùng cách nhiệt 3 lớp (BB-THUNG-01) kèm đá gel giữ lạnh 0°C – 4°C suốt 6 giờ, đảm bảo độ tươi tuyệt đối.'
      },
      {
        id: 'p1',
        groupId: 'payment',
        q: 'Tôi có bị trói buộc hợp đồng hay tự động gia hạn ngầm không?',
        a: 'Tuyệt đối KHÔNG. Tuân thủ Luật Bảo vệ người tiêu dùng 19/2023, bạn có quyền dừng gói 1 chạm hoặc hủy liên kết thẻ / đối tác thanh toán bất kỳ lúc nào ngay tại trang tài khoản. Mova Fresh cam kết gửi thông báo trước ít nhất 7 ngày làm việc trước khi hết chu kỳ gói để bạn chủ động quyết định.'
      },
      {
        id: 'p2',
        groupId: 'payment',
        q: 'Fresh Credit là gì? Tôi nạp tiền vào có rút ra được không?',
        a: 'Fresh Credit là điểm suất ăn trả trước khép kín nội bộ theo Thông tư 99/2025/TT-BTC và Nghị định 52/2024/NĐ-CP, dùng để đổi bữa ăn tại Mova Fresh với chiết khấu khoảng 10%. Khi dừng gói giữa chừng, Mova Fresh hoàn trả 100% tiền ăn các bữa chưa giao về tài khoản ngân hàng của bạn trong 7 ngày làm việc.'
      },
      {
        id: 'p3',
        groupId: 'payment',
        q: 'Tại sao Mova Fresh áp dụng nguyên tắc thanh toán trả trước (Zero COD)?',
        a: 'Thực phẩm sơ chế tươi sống theo khẩu vị riêng của gia đình bạn không thể tái sử dụng nếu đơn bị hủy ngang. Mô hình Zero COD trả trước giúp triệt tiêu rủi ro tồn kho nông sản, bảo vệ dòng tiền lành mạnh và cho phép Mova Fresh giữ mức giá ưu đãi tốt nhất cho khách hàng.'
      },
      {
        id: 'p4',
        groupId: 'payment',
        q: 'Chính sách giới thiệu bạn bè nhận thưởng 100.000đ hoạt động ra sao?',
        a: 'Cơ chế hai chiều: Bạn bè đăng ký qua mã giới thiệu của bạn được giảm trực tiếp 100.000đ vào đơn đầu tiên (áp dụng cho cả VietQR, Thẻ và Fresh Credit). Đồng thời, tài khoản của bạn nhận ngay +100.000đ vào ngăn ưu đãi Fresh Credit ngay khi bạn bè thanh toán thành công.'
      },
      {
        id: 'd1',
        groupId: 'delivery',
        q: 'Nếu tôi không có ở nhà lúc xe lạnh giao tới thì sao?',
        a: 'Thùng cách nhiệt chuyên dụng kèm đá gel giữ lạnh chuẩn 0–4°C suốt 6 giờ. Bạn có thể chọn hướng dẫn giao lạnh: "Gửi lễ tân/bảo vệ chung cư" hoặc "Giao tại cửa căn hộ". Shipper sẽ chụp ảnh hiện trường rõ nét để bạn yên tâm nhận hàng khi về nhà.'
      },
      {
        id: 'd2',
        groupId: 'delivery',
        q: 'Quy trình hoàn tiền các bữa chưa giao diễn ra trong bao lâu?',
        a: 'Mova Fresh cam kết hoàn tiền 100% tiền ăn cho các bữa ăn chưa giao trong vòng 7 ngày làm việc kể từ khi bạn bấm Dừng gói hoặc liên hệ CSKH. Số tiền được chuyển khoản trực tiếp về tài khoản ngân hàng hoặc phương thức nguồn của bạn.'
      },
      {
        id: 'd3',
        groupId: 'delivery',
        q: 'Tôi là khách hàng doanh nghiệp hoặc cá nhân cần hóa đơn đỏ GTGT thì sao?',
        a: 'Căn cứ Điều 9 Nghị định 254/2026/NĐ-CP, Mova Fresh tự động phát hành hóa đơn điện tử GTGT hợp pháp cho từng lần giao hàng thực tế. Bạn có thể tải hóa đơn trực tiếp tại tab Quản lý đơn hàng hoặc nhận qua email công ty.'
      }
    ]
  }
};
