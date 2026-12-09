/**
 * Loại tài khoản & trường nhập cho Wizard khởi tạo (PLAN 5.2, 6.1). Thuần TypeScript — test độc lập.
 * Mỗi loại khai báo danh sách trường; form trong UI dựng tự động từ đây,
 * và `buildAccountInput` kiểm tra + chuyển thành dữ liệu gửi RPC create_account_with_opening.
 */
import { addMonths, format, parseISO, isValid } from "date-fns";
import { parseVndInput } from "./money";

export type AccountType =
  | "CASH" | "BANK" | "EWALLET" | "CREDIT_CARD" | "SAVINGS_DEPOSIT" | "GOLD" | "FOREIGN_CURRENCY"
  | "STOCK" | "FUND" | "REAL_ESTATE" | "VEHICLE" | "OTHER_ASSET" | "RECEIVABLE" | "LOAN";

export type WizardGroup = "WALLET" | "ASSET" | "DEBT";

export type FieldKind = "text" | "money" | "number" | "percent" | "day" | "date" | "select" | "boolean";

export interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  /** Giá trị mặc định khi mở form. */
  defaultValue?: string;
}

export interface AccountTypeSpec {
  type: AccountType;
  label: string;
  group: WizardGroup;
  /** Nợ: số dư đầu kỳ ghi âm (tiền ra). */
  liability: boolean;
  /** Có số lượng (vàng, ngoại tệ, CK, quỹ). */
  hasQuantity: boolean;
  /** Nhãn cho ô số dư đầu kỳ. */
  openingLabel: string;
  fields: FieldSpec[];
}

const name = (placeholder: string): FieldSpec => ({ key: "name", label: "Tên gọi", kind: "text", required: true, placeholder });
const location = (label: string, placeholder: string, defaultValue?: string): FieldSpec => ({
  key: "location", label, kind: "text", required: true, placeholder, defaultValue,
});
const institution = (label = "Ngân hàng"): FieldSpec => ({ key: "institution", label, kind: "text", required: true, placeholder: "VD: Vietcombank" });

const UNIT_OPTIONS = [
  { value: "CHI", label: "Chỉ" },
  { value: "LUONG", label: "Lượng (cây)" },
  { value: "GRAM", label: "Gram" },
];

export const ACCOUNT_TYPES: Record<AccountType, AccountTypeSpec> = {
  CASH: {
    type: "CASH", label: "Tiền mặt", group: "WALLET", liability: false, hasQuantity: false, openingLabel: "Số tiền hiện có",
    fields: [name("VD: Ví tiền mặt"), location("Nơi giữ", "VD: Ở nhà", "Ở nhà")],
  },
  BANK: {
    type: "BANK", label: "Tài khoản ngân hàng", group: "WALLET", liability: false, hasQuantity: false, openingLabel: "Số dư hiện tại",
    fields: [name("VD: VCB lương"), institution(), { key: "last4", label: "4 số cuối (tùy chọn)", kind: "text", required: false, placeholder: "1234" }],
  },
  EWALLET: {
    type: "EWALLET", label: "Ví điện tử", group: "WALLET", liability: false, hasQuantity: false, openingLabel: "Số dư hiện tại",
    fields: [name("VD: MoMo"), location("Ứng dụng", "VD: MoMo, ZaloPay", "Điện thoại")],
  },
  SAVINGS_DEPOSIT: {
    type: "SAVINGS_DEPOSIT", label: "Sổ tiết kiệm", group: "ASSET", liability: false, hasQuantity: false, openingLabel: "Số tiền gửi (gốc)",
    fields: [
      name("VD: Sổ TK 12 tháng"), institution(),
      { key: "term_months", label: "Kỳ hạn (tháng)", kind: "number", required: true, placeholder: "12" },
      { key: "interest_rate", label: "Lãi suất (%/năm)", kind: "percent", required: true, placeholder: "5,5" },
      { key: "opened_on", label: "Ngày gửi", kind: "date", required: true },
      { key: "maturity_on", label: "Ngày đáo hạn (bỏ trống = tự tính)", kind: "date", required: false },
      { key: "auto_renew", label: "Tự động tái tục", kind: "boolean", required: true, defaultValue: "true" },
      {
        key: "interest_payout", label: "Cách nhận lãi", kind: "select", required: true, defaultValue: "END_OF_TERM",
        options: [
          { value: "END_OF_TERM", label: "Cuối kỳ" },
          { value: "MONTHLY", label: "Hằng tháng" },
          { value: "ADD_TO_PRINCIPAL", label: "Nhập gốc" },
        ],
      },
    ],
  },
  GOLD: {
    type: "GOLD", label: "Vàng", group: "ASSET", liability: false, hasQuantity: true, openingLabel: "Giá trị hiện tại (ước tính)",
    fields: [
      name("VD: Vàng cưới"),
      { key: "asset_code", label: "Loại vàng", kind: "text", required: true, placeholder: "VD: SJC, 9999, nhẫn trơn", defaultValue: "SJC" },
      { key: "unit", label: "Đơn vị", kind: "select", required: true, options: UNIT_OPTIONS, defaultValue: "CHI" },
      { key: "quantity", label: "Số lượng", kind: "number", required: true, placeholder: "5" },
      location("Nơi cất", "VD: Két ở nhà", "Ở nhà"),
    ],
  },
  FOREIGN_CURRENCY: {
    type: "FOREIGN_CURRENCY", label: "Ngoại tệ", group: "ASSET", liability: false, hasQuantity: true, openingLabel: "Quy ra VNĐ (ước tính)",
    fields: [
      name("VD: USD tiết kiệm"),
      { key: "asset_code", label: "Mã ngoại tệ", kind: "text", required: true, placeholder: "USD", defaultValue: "USD" },
      { key: "quantity", label: "Số lượng ngoại tệ", kind: "number", required: true, placeholder: "1000" },
      location("Nơi cất", "VD: Ở nhà / ngân hàng", "Ở nhà"),
    ],
  },
  STOCK: {
    type: "STOCK", label: "Cổ phiếu", group: "ASSET", liability: false, hasQuantity: true, openingLabel: "Giá trị thị trường (ước tính)",
    fields: [
      name("VD: Cổ phiếu FPT"),
      { key: "asset_code", label: "Mã cổ phiếu", kind: "text", required: true, placeholder: "FPT" },
      { key: "custodian", label: "Công ty chứng khoán", kind: "text", required: true, placeholder: "VD: SSI" },
      { key: "quantity", label: "Số cổ phiếu", kind: "number", required: true, placeholder: "100" },
    ],
  },
  FUND: {
    type: "FUND", label: "Chứng chỉ quỹ", group: "ASSET", liability: false, hasQuantity: true, openingLabel: "Giá trị hiện tại (ước tính)",
    fields: [
      name("VD: Quỹ VESAF"),
      { key: "asset_code", label: "Mã quỹ", kind: "text", required: true, placeholder: "VESAF" },
      { key: "custodian", label: "Công ty quản lý / đại lý", kind: "text", required: true, placeholder: "VD: VinaCapital" },
      { key: "quantity", label: "Số chứng chỉ", kind: "number", required: true, placeholder: "100" },
    ],
  },
  REAL_ESTATE: {
    type: "REAL_ESTATE", label: "Nhà đất", group: "ASSET", liability: false, hasQuantity: false, openingLabel: "Giá trị hiện tại (ước tính)",
    fields: [
      name("VD: Căn hộ đang ở"),
      { key: "cost_basis", label: "Giá mua", kind: "money", required: true },
      { key: "docs_location", label: "Nơi để giấy tờ", kind: "text", required: true, placeholder: "VD: Tủ sắt phòng ngủ" },
      location("Địa chỉ / mô tả", "VD: Quận 7, TP.HCM"),
    ],
  },
  VEHICLE: {
    type: "VEHICLE", label: "Xe", group: "ASSET", liability: false, hasQuantity: false, openingLabel: "Giá trị hiện tại (ước tính)",
    fields: [
      name("VD: Xe máy Vision"),
      { key: "cost_basis", label: "Giá mua", kind: "money", required: true },
      { key: "docs_location", label: "Nơi để giấy tờ xe", kind: "text", required: true, placeholder: "VD: Ví chồng" },
      location("Nơi để xe", "VD: Nhà", "Nhà"),
    ],
  },
  OTHER_ASSET: {
    type: "OTHER_ASSET", label: "Tài sản khác", group: "ASSET", liability: false, hasQuantity: false, openingLabel: "Giá trị hiện tại (ước tính)",
    fields: [
      name("VD: Đồng hồ"),
      { key: "cost_basis", label: "Giá mua", kind: "money", required: true },
      { key: "docs_location", label: "Nơi để giấy tờ / hóa đơn", kind: "text", required: true, placeholder: "VD: Tủ" },
      location("Nơi cất", "VD: Ở nhà", "Ở nhà"),
    ],
  },
  RECEIVABLE: {
    type: "RECEIVABLE", label: "Người khác nợ mình", group: "ASSET", liability: false, hasQuantity: false, openingLabel: "Số tiền họ còn nợ",
    fields: [
      { key: "debtor_name", label: "Ai nợ", kind: "text", required: true, placeholder: "VD: Anh Nam" },
      { key: "expected_collect_on", label: "Dự kiến thu (tùy chọn)", kind: "date", required: false },
    ],
  },
  CREDIT_CARD: {
    type: "CREDIT_CARD", label: "Thẻ tín dụng", group: "DEBT", liability: true, hasQuantity: false, openingLabel: "Dư nợ hiện tại",
    fields: [
      name("VD: Thẻ VIB"), institution(),
      { key: "credit_limit", label: "Hạn mức", kind: "money", required: true },
      { key: "statement_day", label: "Ngày sao kê", kind: "day", required: true, placeholder: "20" },
      { key: "due_day", label: "Ngày hạn thanh toán", kind: "day", required: true, placeholder: "5" },
      { key: "last4", label: "4 số cuối (tùy chọn)", kind: "text", required: false, placeholder: "1234" },
    ],
  },
  LOAN: {
    type: "LOAN", label: "Khoản vay", group: "DEBT", liability: true, hasQuantity: false, openingLabel: "Dư nợ gốc còn lại",
    fields: [
      name("VD: Vay mua nhà"), institution("Bên cho vay"),
      { key: "loan_principal", label: "Số tiền vay ban đầu", kind: "money", required: true },
      { key: "interest_rate", label: "Lãi suất (%/năm)", kind: "percent", required: true, placeholder: "8,5" },
      { key: "term_months", label: "Thời hạn (tháng)", kind: "number", required: true, placeholder: "240" },
      { key: "repay_day", label: "Ngày trả hằng tháng", kind: "day", required: true, placeholder: "10" },
      {
        key: "repay_method", label: "Cách trả", kind: "select", required: true, defaultValue: "EQUAL_PRINCIPAL",
        options: [
          { value: "EQUAL_PRINCIPAL", label: "Gốc đều, lãi giảm dần" },
          { value: "ANNUITY", label: "Trả đều hằng tháng" },
          { value: "OTHER", label: "Khác (nhập tay lịch)" },
        ],
      },
    ],
  },
};

export function typesInGroup(group: WizardGroup): AccountTypeSpec[] {
  return Object.values(ACCOUNT_TYPES).filter((t) => t.group === group);
}

export interface AccountInput {
  account: Record<string, string | number | boolean>;
  openingAmount: number;
  quantity: number | null;
}

export type BuildResult = { ok: true; value: AccountInput } | { ok: false; errors: Record<string, string> };

/** "5,5" / "5.5" → 5.5 ; không hợp lệ → NaN. */
function parseDecimal(s: string): number {
  const t = s.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/**
 * Kiểm tra dữ liệu form (chuỗi người dùng gõ) theo loại tài khoản.
 * Trả lỗi tiếng Việt theo từng ô; hợp lệ → dữ liệu gửi RPC.
 */
export function buildAccountInput(
  type: AccountType,
  raw: Record<string, string>,
  opts: { visibility: "SHARED" | "PRIVATE"; today: string },
): BuildResult {
  const spec = ACCOUNT_TYPES[type];
  const errors: Record<string, string> = {};
  const account: Record<string, string | number | boolean> = { account_type: type, visibility: opts.visibility };
  let quantity: number | null = null;

  for (const f of spec.fields) {
    const v = (raw[f.key] ?? "").trim();
    if (v === "") {
      if (f.required && f.kind !== "boolean") errors[f.key] = `Vui lòng nhập ${f.label.toLowerCase()}`;
      continue;
    }
    switch (f.kind) {
      case "text":
        if (f.key === "last4" && !/^\d{4}$/.test(v)) errors[f.key] = "Nhập đúng 4 chữ số";
        else if (v.length > 80) errors[f.key] = "Tối đa 80 ký tự";
        else account[f.key] = v;
        break;
      case "money": {
        const n = parseVndInput(v);
        if (n === null) errors[f.key] = "Số tiền không hợp lệ";
        else account[f.key] = n;
        break;
      }
      case "number": {
        const n = parseDecimal(v);
        if (!Number.isFinite(n) || n <= 0) errors[f.key] = "Phải là số lớn hơn 0";
        else if (f.key === "quantity") quantity = n;
        else if (!Number.isInteger(n)) errors[f.key] = "Phải là số nguyên";
        else account[f.key] = n;
        break;
      }
      case "percent": {
        const n = parseDecimal(v);
        if (!Number.isFinite(n) || n < 0 || n > 100) errors[f.key] = "Lãi suất từ 0 đến 100";
        else account[f.key] = n;
        break;
      }
      case "day": {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 1 || n > 31) errors[f.key] = "Ngày từ 1 đến 31";
        else account[f.key] = n;
        break;
      }
      case "date":
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !isValid(parseISO(v))) errors[f.key] = "Ngày không hợp lệ";
        else account[f.key] = v;
        break;
      case "select":
        if (!f.options?.some((o) => o.value === v)) errors[f.key] = "Lựa chọn không hợp lệ";
        else account[f.key] = v;
        break;
      case "boolean":
        account[f.key] = v === "true";
        break;
    }
  }

  // Trường "location" là bắt buộc ở DB: loại không hỏi nơi giữ thì suy ra
  if (account.location === undefined) {
    account.location = (account.institution ?? account.custodian ?? account.debtor_name ?? spec.label) as string;
  }
  if (account.name === undefined) {
    account.name = type === "RECEIVABLE" && account.debtor_name ? `${account.debtor_name} nợ` : spec.label;
  }

  // Sổ tiết kiệm: tự tính ngày đáo hạn từ ngày gửi + kỳ hạn
  if (type === "SAVINGS_DEPOSIT" && !errors.opened_on && !errors.term_months && account.opened_on && account.term_months) {
    if (!account.maturity_on) {
      account.maturity_on = format(addMonths(parseISO(account.opened_on as string), account.term_months as number), "yyyy-MM-dd");
    } else if ((account.maturity_on as string) <= (account.opened_on as string)) {
      errors.maturity_on = "Ngày đáo hạn phải sau ngày gửi";
    }
  }
  if (type === "SAVINGS_DEPOSIT" && account.opened_on && (account.opened_on as string) > opts.today) {
    errors.opened_on = "Ngày gửi không được ở tương lai";
  }

  const openingRaw = (raw.opening ?? "").trim();
  let openingAmount = 0;
  if (openingRaw !== "") {
    const n = parseVndInput(openingRaw);
    if (n === null) errors.opening = "Số tiền không hợp lệ";
    else openingAmount = n;
  }
  if (spec.hasQuantity && quantity !== null && openingAmount === 0) {
    errors.opening = "Nhập giá trị ước tính để tính Tài sản ròng";
  }
  if (type === "SAVINGS_DEPOSIT" && openingAmount === 0 && !errors.opening) {
    errors.opening = "Nhập số tiền gửi";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { account, openingAmount, quantity } };
}

/** Số dư hiển thị (nợ là số âm). */
export function signedOpening(type: AccountType, openingAmount: number): number {
  return ACCOUNT_TYPES[type].liability ? -openingAmount : openingAmount;
}
