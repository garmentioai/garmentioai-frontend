import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";
import { useAuth } from "../contexts/AuthContext";
import {
  getSubscriptionPlans,
  createCheckoutSession,
  createCustomerPortalSession,
} from "../services/api";
import { Check, Sparkles, Shield, AlertCircle } from "lucide-react";

const FEATURES = [
  "Ask the AI unlimited questions",
  "Personalized fashion brand",
  "Sourcing, manufacturing, and marketing strategy recommendations",
  "Fashion business planning and forecasting",
  "Generation of brand budgeting excels, tech packs, line sheets and other industry tools",
  "Email response suggestions",
  "Early access to new features",
];

export function PricingPage() {
  const navigate = useNavigate();
  const { user, hasActiveSubscription, loadingSubscription } = useAuth();

  // Sidebar state for all screen sizes
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [plans, setPlans] = useState<any[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<
    "monthly" | "yearly"
  >("monthly");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Listen for window resize to auto-open sidebar on desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsSidebarOpen(true);
      } else {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Load subscription plans
  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    setLoadingPlans(true);
    try {
      const result = await getSubscriptionPlans();
      if (result.success) {
        setPlans(result.data);
      }
    } catch (error) {
      console.error("Error loading plans:", error);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleManageSubscription = async () => {
    const stripeCustomerId = user?.subscription?.stripe_customer_id;

    if (!stripeCustomerId) {
      setMessage({
        type: "error",
        text: "No active subscription found. Please contact support.",
      });
      return;
    }

    setLoadingPortal(true);
    setMessage(null);

    try {
      const result = await createCustomerPortalSession(
        stripeCustomerId,
        window.location.href
      );

      if (result.success && result.url) {
        window.location.href = result.url;
      } else {
        setMessage({
          type: "error",
          text: result.message || "Failed to open customer portal",
        });
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setLoadingPortal(false);
    }
  };

  const handlePlanAction = async (planId: string) => {
    if (!loadingSubscription && hasActiveSubscription) {
      await handleManageSubscription();
    } else {
      await handleSubscribe(planId);
    }
  };

  const handleSubscribe = async (planId: string) => {
    if (!user) {
      setMessage({ type: "error", text: "Please sign in to subscribe" });
      setTimeout(() => navigate("/login"), 2000);
      return;
    }

    setLoadingCheckout(true);
    setMessage(null);
    try {
      const result = await createCheckoutSession(planId, selectedBillingCycle);

      if (result.success && result.url) {
        window.location.href = result.url;
      } else {
        setMessage({
          type: "error",
          text: result.message || "Failed to create checkout session",
        });
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setLoadingCheckout(false);
    }
  };

  const plansContainerClass =
    plans.length === 1
      ? "flex justify-center gap-8 max-w-lg mx-auto"
      : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto";

  return (
    <div className="flex h-screen bg-white">
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* Sidebar toggle button for all screen sizes */}
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className={`fixed top-4 left-4 z-30 p-3 bg-[var(--brand-primary)] text-white rounded-xl shadow-lg hover:bg-[#e54e42] transition-all ${
          isSidebarOpen ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
        aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
      >
        <span className="sr-only">Toggle sidebar</span>
        <svg
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-panel-left"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 3v18" />
        </svg>
      </button>

      <main
        className={`flex-1 overflow-y-auto transition-all duration-300 ${
          isSidebarOpen && window.innerWidth >= 1024 ? "lg:ml-96" : ""
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 py-12">
          {message && (
            <div
              className={`mb-6 border-2 rounded-xl p-4 flex items-center gap-3 max-w-4xl mx-auto animate-slide-down ${
                message.type === "success"
                  ? "bg-green-50 border-green-200 text-green-800"
                  : "bg-red-50 border-red-200 text-red-800"
              }`}
            >
              {message.type === "success" ? (
                <Check className="w-5 h-5" />
              ) : (
                <AlertCircle className="w-5 h-5" />
              )}
              <span className="font-medium">{message.text}</span>
            </div>
          )}
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-[var(--brand-primary)] rounded-2xl mb-6 shadow-lg">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              Elevate Your Style
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Join thousands of fashion-forward individuals who trust Fashion
              GPT for personalized style advice
            </p>
          </div>

          {loadingPlans ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[var(--brand-primary)]"></div>
            </div>
          ) : plans.length > 0 ? (
            <div className="mb-16">
              <div className="flex items-center justify-center mb-8">
                <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setSelectedBillingCycle("monthly")}
                    className={`px-6 py-3 rounded-md text-sm font-medium transition-all ${
                      selectedBillingCycle === "monthly"
                        ? "bg-white text-gray-900 shadow"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    onClick={() => setSelectedBillingCycle("yearly")}
                    className={`px-6 py-3 rounded-md text-sm font-medium transition-all ${
                      selectedBillingCycle === "yearly"
                        ? "bg-white text-gray-900 shadow"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Yearly
                    <span className="ml-2 text-xs text-green-600 font-bold">
                      Save 20%
                    </span>
                  </button>
                </div>
              </div>

              <div className={plansContainerClass}>
                {plans.map((plan, index) => (
                  <div
                    key={plan.id}
                    className={`bg-white rounded-3xl shadow-xl border-2 p-8 relative overflow-hidden transition-all hover:shadow-2xl hover:scale-[1.02] ${
                      index === 1
                        ? "border-[var(--brand-primary)] lg:scale-105"
                        : "border-gray-200"
                    }`}
                  >
                    {index === 1 && (
                      <div className="absolute top-0 right-0 bg-[var(--brand-primary)] text-white text-sm font-bold px-6 py-2 rounded-bl-2xl">
                        POPULAR
                      </div>
                    )}

                    <div className="text-center mb-8">
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">
                        {plan.name}
                      </h3>
                      <div className="flex items-baseline justify-center gap-2 mb-4">
                        <span className="text-6xl font-bold text-[var(--brand-primary)]">
                          $
                          {selectedBillingCycle === "monthly"
                            ? plan.price_monthly
                            : plan.price_yearly}
                        </span>
                        <span className="text-xl text-gray-600">
                          /
                          {selectedBillingCycle === "monthly"
                            ? "month"
                            : "year"}
                        </span>
                      </div>
                      <p className="text-gray-600">
                        {plan.description ||
                          "Everything you need for impeccable style"}
                      </p>
                    </div>

                    <div className="space-y-4 mb-8">
                      {(plan.features && Array.isArray(plan.features)
                        ? plan.features
                        : FEATURES
                      ).map((feature: string, featureIndex: number) => (
                        <div
                          key={featureIndex}
                          className="flex items-start gap-3"
                        >
                          <div className="flex-shrink-0 w-6 h-6 bg-[var(--brand-primary)] rounded-full flex items-center justify-center mt-0.5">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-gray-700">{feature}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => handlePlanAction(plan.id)}
                      disabled={
                        loadingCheckout || loadingPortal || loadingSubscription
                      }
                      className="w-full py-4 bg-[var(--brand-primary)] text-white font-bold rounded-xl hover:bg-[#e54e42] hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {!loadingSubscription && hasActiveSubscription
                        ? loadingPortal
                          ? "Opening Portal..."
                          : "Manage Subscription"
                        : loadingCheckout
                        ? "Processing..."
                        : "Subscribe Now"}
                    </button>

                    <p className="text-center text-sm text-gray-500 mt-4">
                      {hasActiveSubscription ? (
                        <>
                          <Shield className="w-4 h-4 inline mr-1" />
                          Access your billing portal to update plan or cancel
                          anytime.
                        </>
                      ) : (
                        <>
                          {/* <Shield className="w-4 h-4 inline mr-1" /> */}
                          {/* 7-day money-back guarantee */}
                        </>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto mb-16">
              <div className="bg-white rounded-3xl shadow-xl border-2 border-gray-200 p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[var(--brand-primary)] text-white text-sm font-bold px-6 py-2 rounded-bl-2xl">
                  POPULAR
                </div>

                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    Premium Access
                  </h3>
                  <div className="flex items-baseline justify-center gap-2 mb-4">
                    <span className="text-6xl font-bold text-[var(--brand-primary)]">
                      $20
                    </span>
                    <span className="text-xl text-gray-600">/month</span>
                  </div>
                  <p className="text-gray-600">
                    Everything you need for impeccable style
                  </p>
                </div>

                <div className="space-y-4 mb-8">
                  {FEATURES.map((feature, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-[var(--brand-primary)] rounded-full flex items-center justify-center mt-0.5">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate("/chat")}
                  className="w-full py-4 bg-[var(--brand-primary)] text-white font-bold rounded-xl hover:bg-[#e54e42] hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all text-lg"
                >
                  Subscribe Now
                </button>

                {/* <p className="text-center text-sm text-gray-500 mt-4">
                  <Shield className="w-4 h-4 inline mr-1" />
                  7-day money-back guarantee
                </p> */}
              </div>
            </div>
          )}

          {/* <div className="mb-16">
            <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
              Why Fashion GPT?
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {BENEFITS.map((benefit, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-rose-500 rounded-xl flex items-center justify-center mb-4">
                    <benefit.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-slate-600 text-sm">{benefit.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-16">
            <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
              Loved by Style Enthusiasts
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((testimonial, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <img
                      src={testimonial.image}
                      alt={testimonial.name}
                      className="w-12 h-12 rounded-full ring-2 ring-amber-400"
                    />
                    <div>
                      <p className="font-bold text-slate-900">{testimonial.name}</p>
                      <p className="text-sm text-slate-600">{testimonial.role}</p>
                    </div>
                  </div>
                  <p className="text-slate-700 italic">"{testimonial.quote}"</p>
                </div>
              ))}
            </div>
          </div>

          <div className="max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((faq, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl shadow-md overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)}
                    className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
                  >
                    <span className="font-semibold text-slate-900 pr-4">
                      {faq.question}
                    </span>
                    {openFaqIndex === index ? (
                      <ChevronUp className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    )}
                  </button>
                  {openFaqIndex === index && (
                    <div className="px-6 pb-6 text-slate-600">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="text-center bg-gradient-to-br from-amber-50 to-rose-50 rounded-3xl p-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Ready to Transform Your Style?
            </h2>
            <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto">
              Join Fashion GPT today and experience personalized fashion advice
              that fits your lifestyle and elevates your confidence.
            </p>
            <button
              onClick={() => navigate('/chat')}
              className="px-8 py-4 bg-gradient-to-r from-amber-400 to-rose-500 text-white font-bold rounded-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all text-lg"
            >
              Start Your Style Journey
            </button>
          </div> */}
        </div>
      </main>

      <style>{`
        @keyframes slide-down {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
