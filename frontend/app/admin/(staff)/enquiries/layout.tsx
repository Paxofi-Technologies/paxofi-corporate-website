import EnquiryInbox from "./EnquiryInbox";

/** The inbox stays in place while one enquiry opens over it at its own address (D-038). */
export default function EnquiriesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EnquiryInbox />
      {children}
    </>
  );
}
