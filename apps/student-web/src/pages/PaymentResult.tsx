import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, FileClock, LoaderCircle } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { PaystackPaymentTransaction } from "@tapnpay/api-client";
import { api, getApiErrorMessage } from "../lib/api";

export function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const { reference: pathReference } = useParams();
  const reference = searchParams.get("reference") || pathReference || "";
  const [transaction, setTransaction] =
    useState<PaystackPaymentTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const verify = useCallback(async () => {
    if (!reference) {
      setError("The payment reference is missing from the return URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await api.verifyPaystackPayment(reference);
      setTransaction(result);
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not verify this payment."),
      );
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    void verify();
  }, [verify]);

  const successful = transaction?.status === "success";
  const failed =
    transaction?.status === "failed" || transaction?.status === "abandoned";

  return (
    <main className="min-h-screen bg-[#F8F3EC] px-4 py-12">
      <div className="mx-auto max-w-xl rounded-xl border border-[#EADCCB] bg-white p-6 sm:p-8">
        <div
          className={`grid size-12 place-items-center rounded-full ${successful ? "bg-green-50 text-green-700" : failed || error ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}
        >
          {loading ? (
            <LoaderCircle className="size-6 animate-spin" />
          ) : successful ? (
            <CheckCircle2 className="size-6" />
          ) : failed || error ? (
            <CircleAlert className="size-6" />
          ) : (
            <FileClock className="size-6" />
          )}
        </div>
        <h1 className="mt-5 text-2xl font-bold">
          {loading
            ? "Verifying your payment..."
            : successful
              ? "Wallet funded"
              : failed
                ? "Payment not completed"
                : error
                  ? "Could not verify payment"
                  : "Payment is still processing"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#66766D]" role="status">
          {loading
            ? "TapNPay is checking the transaction directly with Paystack."
            : successful
              ? "Paystack confirmed the payment and the verified amount has been credited to your wallet."
              : failed
                ? "Paystack did not confirm this payment. No wallet credit was made."
                : error || "No final payment result is available yet. Check again in a moment."}
        </p>
        {reference && (
          <p className="mt-4 break-all rounded-lg bg-[#F8F3EC] p-3 font-mono text-xs text-[#75685A]">
            Reference: {reference}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {!loading && !successful && !failed && (
            <button
              className="rounded-lg border border-[#EADCCB] px-4 py-2.5 text-sm font-semibold text-[#70470F]"
              onClick={() => void verify()}
              type="button"
            >
              Check again
            </button>
          )}
          <Link
            className="inline-flex rounded-lg bg-[#8A5A16] px-4 py-2.5 text-sm font-semibold text-white no-underline"
            to="/dashboard/wallet"
          >
            Return to wallet
          </Link>
        </div>
      </div>
    </main>
  );
}
