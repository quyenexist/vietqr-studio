import type { ColorPart, PaletteId, StyleGroup, StyleId } from "./design";
import type { ConditionId, ErrorCode } from "./scan-types";

export const LANGUAGES = ["vi", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

type Labels<Key extends string> = Record<Key, string>;

interface ToolText {
  label: string;
  hint: string;
}

export interface Text {
  title: string;
  common: {
    language: string;
    createMode: string;
    checkMode: string;
    modes: string;
    chooseImage: string;
    changeImage: string;
    removeImage: string;
    unreadableImage: string;
    privacy: string;
    sourceCode: string;
  };
  tabs: Labels<"info" | "style" | "layers" | "photo">;
  tools: Record<"select" | "area" | "brush" | "eraser" | "move", ToolText> & { group: string };
  view: Labels<"undo" | "redo" | "zoomIn" | "zoomOut" | "fit">;
  canvas: Labels<"help" | "photoHelp" | "sample" | "code" | "addPicture">;
  layers: Labels<ColorPart | "image">;
  layerPanel: {
    title: string;
    eyes: [string, string, string];
    ownColors: string;
    transparent: string;
    lowContrast: string;
    transparentToggle: string;
    autoColor: string;
    autoColorHint: string;
    palettes: string;
    palette: (name: string) => string;
    reset: string;
  };
  palettes: Labels<PaletteId>;
  colorBar: {
    group: string;
    color: (name: string) => string;
    pick: string;
    current: string;
    brushSize: string;
    brushSizes: [string, string, string];
    area: (count: number) => string;
    scope: string;
    wholeLayer: string;
    thisDot: string;
    thisEye: string;
    changeLogo: string;
    clearColor: string;
    deselect: string;
  };
  swatches: Record<string, string>;
  styles: Labels<StyleId>;
  styleGroups: Labels<StyleGroup>;
  stylePanel: Labels<
    "title" | "groups" | "styles" | "dotSize" | "picture" | "pictureHint" | "logo" | "logoHint" | "logoSize"
  >;
  info: {
    title: string;
    bank: string;
    account: string;
    accountError: (max: number) => string;
    accountHint: string;
    amount: string;
    note: string;
    noteInCode: (note: string) => string;
    noteHint: (max: number) => string;
    caption: string;
    ownerName: string;
    ownerNameHint: string;
    showName: string;
    showAmount: string;
  };
  bankPicker: {
    choose: string;
    search: string;
    placeholder: string;
    close: string;
    none: string;
    count: (count: number) => string;
  };
  photo: Labels<
    | "title"
    | "intro"
    | "help"
    | "choose"
    | "change"
    | "remove"
    | "size"
    | "rotation"
    | "x"
    | "y"
    | "plate"
    | "autoPlate"
    | "reset"
  >;
  save: Labels<"button" | "pngNote" | "svgNote" | "shared" | "downloaded" | "svgDownloaded">;
  scan: Labels<
    "empty" | "pending" | "failed" | "green" | "yellow" | "red" | "advice" | "onLight" | "tryNext" | "errorCode"
  > & { hardWhen: (conditions: string[]) => string };
  conditions: Labels<ConditionId>;
  errors: Labels<ErrorCode>;
  check: {
    title: string;
    intro: string;
    choose: string;
    another: string;
    chosen: string;
    loading: string;
    damaged: string;
    unknownBank: (bin: string) => string;
    anyAmount: string;
    noNote: string;
    amount: string;
    note: string;
    valid: string;
    warning: string;
  };
}

const vi: Text = {
  title: "VietQR Studio: tạo mã chuyển khoản theo phong cách của bạn",
  common: {
    language: "Ngôn ngữ",
    createMode: "Tạo mã",
    checkMode: "Kiểm tra",
    modes: "Chế độ",
    chooseImage: "Chọn ảnh",
    changeImage: "Đổi ảnh",
    removeImage: "Bỏ ảnh",
    unreadableImage: "Không mở được ảnh này. Hãy thử ảnh JPG hoặc PNG.",
    privacy: "Số tài khoản và ảnh chỉ được xử lý trên máy bạn.",
    sourceCode: "Mã nguồn trên GitHub",
  },
  tabs: { info: "Thông tin", style: "Kiểu", layers: "Lớp", photo: "Ảnh" },
  tools: {
    group: "Công cụ",
    select: { label: "Chọn", hint: "Bấm vào một phần của mã để chọn" },
    area: { label: "Khoanh", hint: "Kéo để khoanh vùng cần tô" },
    brush: { label: "Cọ", hint: "Kéo trên mã để tô màu đang chọn" },
    eraser: { label: "Tẩy", hint: "Kéo trên mã để trả về màu của lớp" },
    move: { label: "Dời", hint: "Kéo để di chuyển" },
  },
  view: {
    undo: "Hoàn tác",
    redo: "Làm lại",
    zoomIn: "Phóng to khung nhìn",
    zoomOut: "Thu nhỏ khung nhìn",
    fit: "Vừa khung",
  },
  canvas: {
    help: "Khung vẽ. Có thể chọn lớp trong mục Lớp.",
    photoHelp:
      "Khung vẽ. Phím mũi tên để di chuyển mã, cộng trừ để đổi cỡ, ngoặc vuông để xoay. Có thể chọn lớp trong mục Lớp.",
    sample: "Mã QR minh hoạ",
    code: "Mã VietQR của bạn",
    addPicture: "Thêm ảnh của bạn",
  },
  layers: {
    caption: "Chữ dưới mã",
    image: "Logo",
    eyeBall: "Lõi mắt",
    eyeFrame: "Viền mắt",
    smallEye: "Mắt phụ",
    dots: "Chấm",
    decoration: "Khung trang trí",
    background: "Nền",
  },
  layerPanel: {
    title: "Lớp",
    eyes: ["Trái trên", "Phải trên", "Trái dưới"],
    ownColors: "có màu riêng",
    transparent: "trong suốt",
    lowContrast: "Có phần của mã gần giống màu nền hoặc sáng hơn nền. Nhiều máy sẽ khó quét.",
    transparentToggle: "Nền trong suốt",
    autoColor: "Tự đổi màu theo nền",
    autoColorHint: "Mỗi phần của mã tự lấy màu đậm, tương phản với nền ngay phía sau.",
    palettes: "Bảng màu sẵn",
    palette: (name) => `Bảng màu ${name}`,
    reset: "Đặt lại màu",
  },
  palettes: {
    ink: "Mực xanh",
    paper: "Giấy cam",
    plum: "Hồng mận",
    forest: "Rừng",
    sunset: "Hoàng hôn",
    mono: "Đen trắng",
  },
  colorBar: {
    group: "Màu",
    color: (name) => `Màu ${name}`,
    pick: "Chọn màu khác",
    current: "Màu đang dùng, bấm để chọn màu khác",
    brushSize: "Cỡ nét",
    brushSizes: ["Nhỏ", "Vừa", "To"],
    area: (count) => `Vùng ${count} phần`,
    scope: "Phạm vi",
    wholeLayer: "Cả lớp",
    thisDot: "Chấm này",
    thisEye: "Mắt này",
    changeLogo: "Đổi logo",
    clearColor: "Bỏ màu riêng",
    deselect: "Bỏ chọn",
  },
  swatches: {
    "#111111": "Đen",
    "#2c3e50": "Xanh đen",
    "#0004a6": "Xanh mực",
    "#1a5fb4": "Xanh dương",
    "#1e4a3d": "Xanh rừng",
    "#1f7a3a": "Xanh lá",
    "#85184a": "Hồng mận",
    "#5b1a75": "Tím",
    "#b01c2e": "Đỏ",
    "#9c2c10": "Cam đất",
    "#6b4226": "Nâu",
    "#ffffff": "Trắng",
    "#f8f9e7": "Giấy",
    "#ffdbe8": "Hồng nhạt",
    "#daf0dc": "Lá nhạt",
    "#dceaff": "Trời nhạt",
    "#ffe8a6": "Vàng nhạt",
  },
  styles: {
    classic: "Cổ điển",
    dots: "Chấm tròn",
    fluid: "Nối liền",
    rows: "Sọc ngang",
    columns: "Sọc dọc",
    diamond: "Kim cương",
    hexagon: "Tổ ong",
    leaf: "Lá",
    heart: "Tim",
    star: "Sao",
    flower: "Hoa",
    clover: "Cỏ bốn lá",
    paw: "Chân mèo",
    cat: "Mèo",
    fish: "Cá",
    drop: "Giọt nước",
    halftone: "Ảnh chấm",
    doodle: "Vẽ tay",
    gradient: "Chuyển màu",
    round: "Khung tròn",
    bubbles: "Bong bóng",
    sparkle: "Lấp lánh",
    stitch: "Thêu",
    confetti: "Giấy vụn",
  },
  styleGroups: { shapes: "Hình khối", cute: "Dễ thương", art: "Nghệ thuật" },
  stylePanel: {
    title: "Kiểu",
    groups: "Nhóm kiểu",
    styles: "Kiểu mã",
    dotSize: "Cỡ chấm",
    picture: "Ảnh nền sau chấm",
    pictureHint: "Kiểu này cần ảnh của bạn. Hình đang hiện chỉ để giữ chỗ.",
    logo: "Logo giữa mã",
    logoHint: "Không bắt buộc, dùng được với mọi kiểu trừ Ảnh chấm.",
    logoSize: "Cỡ logo",
  },
  info: {
    title: "Thông tin",
    bank: "Ngân hàng",
    account: "Số tài khoản",
    accountError: (max) => `Chỉ gồm chữ và số, tối đa ${max} ký tự.`,
    accountHint: "App không kiểm tra được tên chủ tài khoản. Hãy quét thử và xem tên hiện ra.",
    amount: "Số tiền (không bắt buộc)",
    note: "Nội dung (không bắt buộc)",
    noteInCode: (note) => `Trong mã: ${note}`,
    noteHint: (max) => `Tối đa ${max} ký tự, tự bỏ dấu.`,
    caption: "In thông tin dưới mã",
    ownerName: "Tên chủ tài khoản",
    ownerNameHint: "Chỉ là chữ trên ảnh, không nằm trong mã.",
    showName: "Tên",
    showAmount: "Số tiền",
  },
  bankPicker: {
    choose: "Chọn ngân hàng",
    search: "Tìm ngân hàng",
    placeholder: "Tìm theo tên hoặc mã BIN",
    close: "Đóng",
    none: "Không tìm thấy ngân hàng nào. Hãy thử tên viết tắt.",
    count: (count) => `${count} ngân hàng`,
  },
  photo: {
    title: "Ghép lên ảnh",
    intro: "Đặt mã lên thiệp, ảnh chụp hoặc poster của bạn. Ảnh không rời khỏi máy.",
    help: "Chọn công cụ Dời rồi kéo mã. Trên điện thoại, dùng hai ngón để phóng to và xoay.",
    choose: "Chọn ảnh nền",
    change: "Đổi ảnh nền",
    remove: "Bỏ ảnh nền",
    size: "Cỡ mã",
    rotation: "Xoay",
    x: "Ngang",
    y: "Dọc",
    plate: "Lót nền mờ cho dễ quét",
    autoPlate: "Ảnh chỗ này quá tối nên app đã lót nền mờ.",
    reset: "Đặt lại vị trí",
  },
  save: {
    button: "Lưu ảnh",
    pngNote: "Gửi qua tin nhắn, mạng xã hội",
    svgNote: "In khổ lớn, sửa trong app thiết kế",
    shared: "Đã mở bảng lưu ảnh.",
    downloaded: "Đã tải ảnh về máy.",
    svgDownloaded: "Đã tải SVG về máy.",
  },
  scan: {
    empty: "Đây là hình minh hoạ. Nhập ngân hàng và số tài khoản để tạo mã.",
    pending: "Đang quét thử…",
    failed: "Không kiểm tra được mã trên trình duyệt này. Hãy tải lại trang hoặc đổi trình duyệt.",
    green: "Quét được, đúng nội dung",
    yellow: "Có máy sẽ khó quét",
    red: "Chưa dùng được",
    advice: "Hãy quét thử bằng app ngân hàng trước khi gửi.",
    onLight: "Quét được trên nền sáng.",
    tryNext: "Hãy thử chấm to hơn, logo nhỏ hơn hoặc màu đậm hơn.",
    errorCode: "Mã lỗi",
    hardWhen: (conditions) => `Khó quét khi ${conditions.join(", ")}.`,
  },
  conditions: {
    original: "xem ở cỡ gốc",
    small: "mã bị thu nhỏ",
    blur: "ảnh bị mờ",
    rotated: "máy cầm nghiêng",
    jpeg: "ảnh bị nén",
    dim: "thiếu sáng",
  },
  errors: {
    QR_NOT_FOUND: "Không tìm thấy mã QR trong ảnh. Hãy chọn ảnh rõ hơn, thấy đủ cả mã.",
    QR_DAMAGED: "Mã QR này chưa quét được. Đừng gửi cho người khác, hãy chỉnh lại trước.",
    QR_MISMATCH: "Thông tin trong mã không khớp với thông tin bạn nhập. Đừng dùng mã này, hãy tạo lại.",
    NOT_VIETQR: "Đây không phải mã QR chuyển khoản ngân hàng.",
    CRC_INVALID: "Mã chuyển khoản này bị lỗi. Đừng chuyển tiền, hãy xin người nhận mã mới.",
    LOGO_TOO_BIG: "Có thể logo đang che mất mã. Hãy thu nhỏ logo.",
    LOW_CONTRAST: "Có thể màu mã quá giống màu nền. Hãy chọn màu mã đậm hơn hoặc nền sáng hơn.",
    DOT_TOO_SMALL: "Có thể các chấm quá nhỏ. Hãy tăng cỡ chấm.",
    QR_CROPPED: "Có thể mã bị cắt mất một phần. Hãy kéo mã vào trọn trong ảnh.",
    BUSY_BACKGROUND: "Có thể ảnh nền quá rối hoặc quá tối. Hãy bật lót nền mờ trong mục Ảnh hoặc đổi ảnh.",
  },
  check: {
    title: "Kiểm tra mã có sẵn",
    intro: "Chọn hoặc thả ảnh có mã QR vào đây để xem mã chuyển tiền cho tài khoản nào. Ảnh không rời khỏi máy bạn.",
    choose: "Chọn ảnh có mã QR",
    another: "Chọn ảnh khác",
    chosen: "Ảnh bạn đã chọn",
    loading: "Đang đọc mã…",
    damaged: "Thấy mã QR nhưng không đọc được. Hãy chọn ảnh rõ hơn.",
    unknownBank: (bin) => `Không rõ (mã ${bin})`,
    anyAmount: "Người chuyển tự nhập",
    noNote: "Không có",
    amount: "Số tiền",
    note: "Nội dung",
    valid: "Mã VietQR hợp lệ",
    warning: "App không biết tên chủ tài khoản. Hãy xem tên trong app ngân hàng trước khi chuyển.",
  },
};

const en: Text = {
  title: "VietQR Studio: bank transfer codes in your own style",
  common: {
    language: "Language",
    createMode: "Create",
    checkMode: "Test",
    modes: "Mode",
    chooseImage: "Choose image",
    changeImage: "Change image",
    removeImage: "Remove image",
    unreadableImage: "This image could not be opened. Try a JPG or PNG.",
    privacy: "Your account number and images never leave your device.",
    sourceCode: "Source code on GitHub",
  },
  tabs: { info: "Details", style: "Style", layers: "Layers", photo: "Photo" },
  tools: {
    group: "Tools",
    select: { label: "Select", hint: "Tap a part of the code to select it" },
    area: { label: "Area", hint: "Drag around the parts to colour" },
    brush: { label: "Brush", hint: "Drag over the code to paint with the current colour" },
    eraser: { label: "Eraser", hint: "Drag over the code to restore the layer colour" },
    move: { label: "Move", hint: "Drag to move" },
  },
  view: { undo: "Undo", redo: "Redo", zoomIn: "Zoom in", zoomOut: "Zoom out", fit: "Fit" },
  canvas: {
    help: "Canvas. Layers can also be selected in the Layers tab.",
    photoHelp:
      "Canvas. Arrow keys move the code, plus and minus resize it, square brackets rotate it. Layers can also be selected in the Layers tab.",
    sample: "Sample QR code",
    code: "Your VietQR code",
    addPicture: "Add your picture",
  },
  layers: {
    caption: "Text below code",
    image: "Logo",
    eyeBall: "Eye centres",
    eyeFrame: "Eye frames",
    smallEye: "Small eyes",
    dots: "Dots",
    decoration: "Decorative ring",
    background: "Background",
  },
  layerPanel: {
    title: "Layers",
    eyes: ["Top left", "Top right", "Bottom left"],
    ownColors: "own colours",
    transparent: "transparent",
    lowContrast: "Part of the code is too close to the background colour, or lighter than it. Many phones will struggle.",
    transparentToggle: "Transparent background",
    autoColor: "Match colours to the background",
    autoColorHint: "Each part of the code takes a dark colour that stands out from what is behind it.",
    palettes: "Colour presets",
    palette: (name) => `${name} palette`,
    reset: "Reset colours",
  },
  palettes: {
    ink: "Blue ink",
    paper: "Orange paper",
    plum: "Plum",
    forest: "Forest",
    sunset: "Sunset",
    mono: "Black and white",
  },
  colorBar: {
    group: "Colours",
    color: (name) => name,
    pick: "Pick another colour",
    current: "Current colour, press to pick another",
    brushSize: "Brush size",
    brushSizes: ["Small", "Medium", "Large"],
    area: (count) => `${count} parts selected`,
    scope: "Scope",
    wholeLayer: "Whole layer",
    thisDot: "This dot",
    thisEye: "This eye",
    changeLogo: "Change logo",
    clearColor: "Clear own colour",
    deselect: "Deselect",
  },
  swatches: {
    "#111111": "Black",
    "#2c3e50": "Slate",
    "#0004a6": "Ink blue",
    "#1a5fb4": "Blue",
    "#1e4a3d": "Forest green",
    "#1f7a3a": "Green",
    "#85184a": "Plum",
    "#5b1a75": "Purple",
    "#b01c2e": "Red",
    "#9c2c10": "Burnt orange",
    "#6b4226": "Brown",
    "#ffffff": "White",
    "#f8f9e7": "Paper",
    "#ffdbe8": "Light pink",
    "#daf0dc": "Light green",
    "#dceaff": "Light blue",
    "#ffe8a6": "Light yellow",
  },
  styles: {
    classic: "Classic",
    dots: "Dots",
    fluid: "Fluid",
    rows: "Rows",
    columns: "Columns",
    diamond: "Diamonds",
    hexagon: "Honeycomb",
    leaf: "Leaf",
    heart: "Hearts",
    star: "Stars",
    flower: "Flowers",
    clover: "Clover",
    paw: "Paws",
    cat: "Cats",
    fish: "Fish",
    drop: "Drops",
    halftone: "Photo dots",
    doodle: "Doodle",
    gradient: "Gradient",
    round: "Round frame",
    bubbles: "Bubbles",
    sparkle: "Sparkle",
    stitch: "Stitch",
    confetti: "Confetti",
  },
  styleGroups: { shapes: "Shapes", cute: "Cute", art: "Artistic" },
  stylePanel: {
    title: "Style",
    groups: "Style groups",
    styles: "Code styles",
    dotSize: "Dot size",
    picture: "Picture behind the dots",
    pictureHint: "This style needs your own picture. The one shown is only a placeholder.",
    logo: "Centre logo",
    logoHint: "Optional. Works with every style except Photo dots.",
    logoSize: "Logo size",
  },
  info: {
    title: "Details",
    bank: "Bank",
    account: "Account number",
    accountError: (max) => `Letters and digits only, up to ${max} characters.`,
    accountHint: "This app cannot look up the account holder. Scan the code and check the name.",
    amount: "Amount in VND (optional)",
    note: "Message (optional)",
    noteInCode: (note) => `In the code: ${note}`,
    noteHint: (max) => `Up to ${max} characters, accents are removed.`,
    caption: "Print details below the code",
    ownerName: "Account holder",
    ownerNameHint: "Only text on the image, not part of the code.",
    showName: "Name",
    showAmount: "Amount",
  },
  bankPicker: {
    choose: "Choose a bank",
    search: "Search banks",
    placeholder: "Search by name or BIN",
    close: "Close",
    none: "No bank found. Try its short name.",
    count: (count) => `${count} ${count === 1 ? "bank" : "banks"}`,
  },
  photo: {
    title: "Place on a photo",
    intro: "Put the code on your card, photo or poster. The photo never leaves your device.",
    help: "Pick the Move tool and drag the code. On a phone, use two fingers to resize and rotate.",
    choose: "Choose photo",
    change: "Change photo",
    remove: "Remove photo",
    size: "Code size",
    rotation: "Rotation",
    x: "Horizontal",
    y: "Vertical",
    plate: "Soft plate for easier scanning",
    autoPlate: "The photo is too dark here, so a soft plate was added.",
    reset: "Reset position",
  },
  save: {
    button: "Save",
    pngNote: "For messages and social media",
    svgNote: "For large prints and design apps",
    shared: "Share sheet opened.",
    downloaded: "Image downloaded.",
    svgDownloaded: "SVG downloaded.",
  },
  scan: {
    empty: "This is a sample. Enter a bank and account number to create your code.",
    pending: "Test scanning…",
    failed: "The code could not be checked in this browser. Reload the page or try another browser.",
    green: "Scans correctly",
    yellow: "Some phones may struggle",
    red: "Not usable yet",
    advice: "Try it with a banking app before you share it.",
    onLight: "Scans on light backgrounds.",
    tryNext: "Try bigger dots, a smaller logo or darker colours.",
    errorCode: "Error code",
    hardWhen: (conditions) => `Hard to scan when ${conditions.join(", ")}.`,
  },
  conditions: {
    original: "shown at full size",
    small: "the code is small",
    blur: "the image is blurry",
    rotated: "the phone is tilted",
    jpeg: "the image is compressed",
    dim: "the light is low",
  },
  errors: {
    QR_NOT_FOUND: "No QR code found. Choose a clearer image that shows the whole code.",
    QR_DAMAGED: "This QR code cannot be scanned yet. Adjust it before you share it.",
    QR_MISMATCH: "The code does not match the details you entered. Do not use it, create it again.",
    NOT_VIETQR: "This is not a bank transfer QR code.",
    CRC_INVALID: "This transfer code is corrupted. Do not pay, ask the recipient for a new one.",
    LOGO_TOO_BIG: "The logo may cover too much of the code. Make it smaller.",
    LOW_CONTRAST: "The code may be too close to the background colour. Use a darker code or a lighter background.",
    DOT_TOO_SMALL: "The dots may be too small. Increase the dot size.",
    QR_CROPPED: "Part of the code may be cut off. Move it fully inside the photo.",
    BUSY_BACKGROUND: "The photo may be too busy or too dark. Turn on the soft plate in the Photo tab or change the photo.",
  },
  check: {
    title: "Check an existing code",
    intro: "Choose or drop an image with a QR code to see which account it pays. The image never leaves your device.",
    choose: "Choose a QR image",
    another: "Choose another image",
    chosen: "The image you chose",
    loading: "Reading the code…",
    damaged: "There is a QR code, but it cannot be read. Choose a clearer image.",
    unknownBank: (bin) => `Unknown (BIN ${bin})`,
    anyAmount: "Entered by the payer",
    noNote: "None",
    amount: "Amount",
    note: "Message",
    valid: "Valid VietQR code",
    warning: "This app does not know the account holder. Check the name in your banking app before you pay.",
  },
};

export const TEXTS: Record<Language, Text> = { vi, en };
