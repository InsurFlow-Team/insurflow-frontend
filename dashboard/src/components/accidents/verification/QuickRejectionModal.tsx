import { useState } from "react";
import { FileX, ShieldAlert } from "lucide-react";
import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import Textarea from "../../ui/Textarea";
import type { ContractErrorInfo } from "../../../api/contractErrors";

export interface QuickRejectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  plateNumber: string;
  incidentDate: string;
  errorInfo: ContractErrorInfo | null;
  onConfirm: (notes: string) => void;
}

export default function QuickRejectionModal({
  isOpen,
  onClose,
  plateNumber,
  incidentDate,
  errorInfo,
  onConfirm,
}: QuickRejectionModalProps) {
  const [notes, setNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(notes);
  };

  const legalReason =
    errorInfo?.legalReasonAr ||
    errorInfo?.messageAr ||
    "عدم توفر تغطية تأمينية سارية";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400" dir="rtl">
          <FileX className="h-5 w-5" />
          <span>تسجيل رفض نظامي رسمي للبلاغ</span>
        </div>
      }
      size="md"
    >
      <form onSubmit={handleSubmit} dir="rtl" className="space-y-4 text-text">
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 space-y-2 text-sm">
          <div className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>حماية الموقف القانوني للشركة</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            وفقاً لتعليمات هيئة التأمين، يتم توثيق هذا الإجراء رسمياً مع تسجيل السبب النظامي لحماية الشركة في حال النزاع القضائي.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs bg-surface-muted/50 p-3 rounded-lg border border-border">
          <div>
            <span className="text-muted-foreground block">رقم اللوحة:</span>
            <span className="font-semibold text-text">{plateNumber || "—"}</span>
          </div>
          <div>
            <span className="text-muted-foreground block">تاريخ وقوع الحادث:</span>
            <span className="font-semibold text-text">{incidentDate || "—"}</span>
          </div>
          <div className="col-span-2 pt-1 border-t border-border">
            <span className="text-muted-foreground block">السبب النظامي للرفض:</span>
            <span className="font-semibold text-red-600 dark:text-red-400">
              {legalReason}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5 text-text">
            ملاحظات موظف المطالبات / إفادة المتصل:
          </label>
          <Textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: تم إبلاغ المتصل بعدم سريان الوثيقة في تاريخ الحادث وتزويده برقم الرفض..."
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="secondary" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="destructive" className="gap-1.5">
            <FileX className="h-4 w-4" />
            <span>تأكيد تسجيل الرفض</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
}
