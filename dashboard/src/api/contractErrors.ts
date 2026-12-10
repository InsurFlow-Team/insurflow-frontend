import axios from "axios";

export type ErrorCategory =
  | "policy_eligibility"
  | "not_found"
  | "validation"
  | "technical"
  | "authorization"
  | "duplicate";

export interface ContractErrorInfo {
  code: string;
  category: ErrorCategory;
  titleAr: string;
  titleEn: string;
  messageAr: string;
  messageEn: string;
  legalReasonAr?: string;
  canQuickReject?: boolean;
  canRequestOverride?: boolean;
  canRetry?: boolean;
  statusHttp?: number;
}

export const CONTRACT_ERRORS: Record<string, Omit<ContractErrorInfo, "code">> = {
  // --- Policy & Eligibility ---
  POLICY_EXPIRED: {
    category: "policy_eligibility",
    titleAr: "وثيقة التأمين منتهية الصلاحية",
    titleEn: "Policy Expired",
    messageAr:
      "وثيقة التأمين انتهت صلاحيتها قبل تاريخ وقوع الحادث، ولا تغطي هذا البلاغ بشكل نظامي.",
    messageEn: "The policy expired before the incident date and is not eligible for coverage.",
    legalReasonAr: "انتهاء سريان وثيقة التأمين بتاريخ وقوع الحادث وفق سجلات الشركة",
    canQuickReject: true,
    canRequestOverride: true,
    canRetry: false,
  },
  POLICY_CANCELLED: {
    category: "policy_eligibility",
    titleAr: "وثيقة التأمين ملغاة",
    titleEn: "Policy Cancelled",
    messageAr:
      "تم إلغاء وثيقة التأمين مسبقاً من قِبل الشركة وليست سارية المفعول.",
    messageEn: "The policy has been cancelled and is no longer in effect.",
    legalReasonAr: "إلغاء وثيقة التأمين مسبقاً قبل وقوع الحادث",
    canQuickReject: true,
    canRequestOverride: true,
    canRetry: false,
  },
  POLICY_NOT_ACTIVE_ON_DATE: {
    category: "policy_eligibility",
    titleAr: "الوثيقة غير سارية بتاريخ الحادث",
    titleEn: "Policy Not Active on Incident Date",
    messageAr:
      "تاريخ وقوع الحادث يقع خارج فترة التغطية التأمينية الفعلية للوثيقة.",
    messageEn: "The incident date falls outside the active coverage window of this policy.",
    legalReasonAr: "تاريخ الحادث خارج الفترة الزمنية المغطاة بالوثيقة",
    canQuickReject: true,
    canRequestOverride: true,
    canRetry: false,
  },
  POLICY_NOT_FOUND: {
    category: "not_found",
    titleAr: "لا يوجد سجل وثيقة تأمين سارية",
    titleEn: "Policy Not Found",
    messageAr:
      "لم يتم العثور على وثيقة تأمين سارية مطابقة للبيانات المدخلة في النظام.",
    messageEn: "No active or recorded policy matches the specified search criteria.",
    legalReasonAr: "عدم وجود سجل لوثيقة تأمين صادرة عن الشركة لهذه المركبة",
    canQuickReject: true,
    canRequestOverride: false,
    canRetry: true,
  },
  VEHICLE_NOT_FOUND: {
    category: "not_found",
    titleAr: "المركبة غير مسجلة بوثيقة سارية بالشركة",
    titleEn: "Vehicle Not Found",
    messageAr:
      "رقم لوحة المركبة غير مسجل لدى قاعدة بيانات الشركة كمركبة مشمولة بوثيقة سارية.",
    messageEn: "The vehicle plate number is not registered under an active policy with the company.",
    legalReasonAr: "المركبة غير مؤمنة لدى الشركة في سجلات وثائق المركبات",
    canQuickReject: true,
    canRequestOverride: false,
    canRetry: true,
  },
  VEHICLE_MISMATCH: {
    category: "validation",
    titleAr: "عدم تطابق بيانات المركبة والوثيقة",
    titleEn: "Vehicle-Policy Mismatch",
    messageAr:
      "رقم اللوحة المدخل لا يتطابق مع بيانات المركبة المشمولة ضمن هذه الوثيقة.",
    messageEn: "The plate number entered does not match the vehicle bound to this policy.",
    legalReasonAr: "عدم تطابق رقم لوحة المركبة مع الوثيقة المحددة",
    canQuickReject: false,
    canRequestOverride: true,
    canRetry: true,
  },
  AMBIGUOUS_POLICY_SELECTION: {
    category: "policy_eligibility",
    titleAr: "المركبة تمتلك أكثر من وثيقة",
    titleEn: "Ambiguous Policy Selection",
    messageAr:
      "للمركبة وثيقتان (إلزامي وتكميلي)، يرجى تحديد نوع الوثيقة المطلوبة للمطالبة.",
    messageEn: "The vehicle has multiple policies. Please specify policy kind.",
    legalReasonAr: "تعدد وثائق التأمين للمركبة يستوجب تحديد نوع التغطية",
    canQuickReject: false,
    canRequestOverride: false,
    canRetry: true,
  },
  WRONG_POLICY_KIND: {
    category: "policy_eligibility",
    titleAr: "نوع الوثيقة غير مطابق",
    titleEn: "Wrong Policy Kind",
    messageAr:
      "مطالبة الأضرار الذاتية تحتاج إلى وثيقة تكميلية (شامل).",
    messageEn: "Own damage claims require a complementary policy.",
    legalReasonAr: "الوثيقة المختارة لا تغطي الأضرار الذاتية للمركبة",
    canQuickReject: true,
    canRequestOverride: false,
    canRetry: true,
  },

  // --- Input Validation ---
  INVALID_INCIDENT_DATE: {
    category: "validation",
    titleAr: "تاريخ الحادث غير صالح",
    titleEn: "Invalid Incident Date",
    messageAr:
      "تاريخ وقوع الحادث غير صالح أو يقع في المستقبل. يرجى تصحيح التاريخ.",
    messageEn: "The incident date is invalid or in the future.",
    canRetry: true,
  },
  VALIDATION_ERROR: {
    category: "validation",
    titleAr: "بيانات الإدخال ناقصة أو غير صحيحة",
    titleEn: "Validation Error",
    messageAr:
      "يرجى التأكد من استكمال كافة الحقول الإلزامية بصيغة صحيحة قبل المتابعة.",
    messageEn: "Please ensure all mandatory fields are provided with correct formatting.",
    canRetry: true,
  },

  // --- Duplicates ---
  DUPLICATE_CLAIM_DETECTED: {
    category: "duplicate",
    titleAr: "اشتباه تكرار بلاغ حادث",
    titleEn: "Duplicate Incident Suspected",
    messageAr:
      "تم رصد بلاغ سابق مسجل لنفس المركبة في نطاق زمني ومكاني متطابق.",
    messageEn: "A previously registered claim was detected for this vehicle near the same time and place.",
    canRetry: false,
  },

  // --- System & Network ---
  ENDPOINT_NOT_FOUND: {
    category: "technical",
    titleAr: "خدمة الربط غير متاحة مؤقتاً",
    titleEn: "Service Unavailable",
    messageAr:
      "الخدمة المطلوبة على الخادم تحت التحديث أو غير متاحة في الوقت الحالي.",
    messageEn: "The requested backend service is currently unavailable or under deployment.",
    canRetry: true,
  },
  NETWORK_ERROR: {
    category: "technical",
    titleAr: "تعذر الاتصال بالخادم",
    titleEn: "Network Connection Failed",
    messageAr:
      "تعذر الوصول إلى خوادم الشركة. يرجى التحقق من اتصال الإنترنت والمحاولة ثانية.",
    messageEn: "Could not reach the server. Please check your network connection and retry.",
    canRetry: true,
  },
  UNAUTHORIZED: {
    category: "authorization",
    titleAr: "انتهت جلسة العمل",
    titleEn: "Session Expired",
    messageAr: "انتهت صلاحية تسجيل الدخول، يرجى تسجيل الدخول مجدداً للمتابعة.",
    messageEn: "Your session has expired. Please sign in again.",
    canRetry: false,
  },
  FORBIDDEN: {
    category: "authorization",
    titleAr: "صلاحيات غير كافية",
    titleEn: "Access Denied",
    messageAr: "لا تملك الصلاحية اللازمة لتنفيذ هذه العملية.",
    messageEn: "You do not have the required permissions to perform this action.",
    canRetry: false,
  },
};

/**
 * Parses any thrown error into a normalized, structured Arabic-first contract error.
 */
export function parseContractError(error: unknown): ContractErrorInfo {
  if (typeof error === "object" && error !== null) {
    const errorObj = error as Record<string, unknown>;
    const response = errorObj.response as {
      status?: number;
      data?: {
        success?: boolean;
        message?: string;
        errors?: Array<{ code?: string; details?: string }>;
      };
    } | undefined;

    const status = response?.status;
    const backendData = response?.data;
    const backendCode =
      backendData?.errors?.[0]?.code ||
      (typeof errorObj.code === "string" ? errorObj.code : undefined);

    if (backendCode && CONTRACT_ERRORS[backendCode]) {
      return {
        code: backendCode,
        statusHttp: status,
        ...CONTRACT_ERRORS[backendCode],
      };
    }

    if (status === 404) {
      return {
        code: "ENDPOINT_NOT_FOUND",
        statusHttp: 404,
        ...CONTRACT_ERRORS.ENDPOINT_NOT_FOUND,
      };
    }

    if (status === 401) {
      return {
        code: "UNAUTHORIZED",
        statusHttp: 401,
        ...CONTRACT_ERRORS.UNAUTHORIZED,
      };
    }
    if (status === 403) {
      return {
        code: "FORBIDDEN",
        statusHttp: 403,
        ...CONTRACT_ERRORS.FORBIDDEN,
      };
    }

    if (axios.isAxiosError(error) && !error.response) {
      return {
        code: "NETWORK_ERROR",
        ...CONTRACT_ERRORS.NETWORK_ERROR,
      };
    }

    const customMessage = backendData?.message;
    if (status || customMessage) {
      return {
        code: backendCode ?? `HTTP_${status ?? 500}`,
        category: "technical",
        statusHttp: status,
        titleAr: "خطأ أثناء معالجة الطلب",
        titleEn: "Request Processing Error",
        messageAr:
          customMessage ||
          "حدث خطأ غير متوقع أثناء معالجة الطلب. يرجى المحاولة مرة أخرى.",
        messageEn:
          customMessage ||
          "An unexpected error occurred while processing the request. Please retry.",
        canRetry: true,
      };
    }
  }

  // Generic Javascript Error
  if (error instanceof Error) {
    return {
      code: "CLIENT_ERROR",
      category: "technical",
      titleAr: "خطأ في النظام",
      titleEn: "System Error",
      messageAr: error.message || "حدث خطأ غير متوقع في واجهة النظام.",
      messageEn: error.message || "An unexpected client-side error occurred.",
      canRetry: true,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    category: "technical",
    titleAr: "خطأ غير متوقع",
    titleEn: "Unexpected Error",
    messageAr: "حدث خطأ غير معروف، يرجى المحاولة لاحقاً.",
    messageEn: "An unknown error occurred. Please try again later.",
    canRetry: true,
  };
}
