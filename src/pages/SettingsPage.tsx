import { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Sidebar } from "../components/Sidebar";
import {
  updateUserInfoApi,
  getSubscriptionPlans,
  createCheckoutSession,
  createCustomerPortalSession,
  getSubscriptionDetails,
  resetPassword,
} from "../services/api";
import {
  User,
  Lock,
  Bell,
  CreditCard,
  Trash2,
  Upload,
  Check,
  AlertCircle,
} from "lucide-react";

type SettingsTab =
  | "profile"
  | "password"
  // | "notifications"
  | "subscription"
  | "danger";

export function SettingsPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user, refreshUser, deleteAccount } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    phone: "",
    age: "",
    gender: "Male",
    marital_status: "Single",
    about: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        age: user.age?.toString() || "",
        gender: user.gender || "Male",
        marital_status: user.marital_status || "Single",
        about: user.about || "",
      });
      setImagePreview(user.profile_picture || null);
    }
  }, [user]);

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

  useEffect(() => {
    if (activeTab === "subscription") {
      loadSubscriptionData();
    }
  }, [activeTab, user]);

  const loadSubscriptionData = async () => {
    if (!user?.id) return;

    setLoadingSubscription(true);
    try {
      const [subResult, plansResult] = await Promise.all([
        getSubscriptionDetails(user.id),
        getSubscriptionPlans(),
      ]);

      if (subResult.success) {
        setSubscriptionData(subResult.data);
      }

      if (plansResult.success) {
        setPlans(plansResult.data);
      }
    } catch (error) {
      console.error("Error loading subscription data:", error);
    } finally {
      setLoadingSubscription(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    console.log("planId:", planId);
    setLoadingSubscription(true);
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
      setLoadingSubscription(false);
    }
  };

  const handleManageSubscription = async () => {
    if (!subscriptionData?.stripe_customer_id) {
      setMessage({ type: "error", text: "No subscription found" });
      return;
    }

    setLoadingSubscription(true);
    setMessage(null);
    try {
      const result = await createCustomerPortalSession(
        subscriptionData.stripe_customer_id,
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
      setLoadingSubscription(false);
    }
  };

  const [passwordData, setPasswordData] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);

  const [notifications, setNotifications] = useState({
    styleUpdates: true,
    trendAlerts: true,
    monthlyTips: false,
    productRecommendations: true,
  });

  const [subscriptionData, setSubscriptionData] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [loadingSubscription, setLoadingSubscription] = useState(false);
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<
    "monthly" | "yearly"
  >("monthly");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSaveProfile = async () => {
    setIsLoading(true);
    setMessage(null);
    try {
      const result = await updateUserInfoApi(
        profileData.name,
        profileData.email,
        imageFile,
        {
          ...profileData,
          age: Number(profileData.age) || null,
        }
      );

      if (result.success) {
        await refreshUser();
        setMessage({ type: "success", text: "Profile updated successfully!" });
        setImageFile(null); // Reset after successful upload
      } else {
        throw new Error(result.message || "Failed to update profile.");
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePassword = async () => {
    setMessage(null);

    if (!passwordData.current || !passwordData.new || !passwordData.confirm) {
      setMessage({
        type: "error",
        text: "Please fill in all password fields.",
      });
      return;
    }

    if (passwordData.new !== passwordData.confirm) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }

    if (passwordData.new.length < 6) {
      setMessage({
        type: "error",
        text: "Password must be at least 6 characters.",
      });
      return;
    }

    try {
      setIsPasswordLoading(true);
      const result = await resetPassword(passwordData.new);

      if (result.success) {
        setPasswordData({ current: "", new: "", confirm: "" });
        setMessage({
          type: "success",
          text: "Password updated successfully.",
        });
      } else {
        setMessage({
          type: "error",
          text: result.message || "Failed to update password.",
        });
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const handleSaveNotifications = () => {
    setMessage({ type: "success", text: "Notification settings saved!" });
  };

  const handleDeleteAccount = async () => {
    setMessage(null);
    setIsDeletingAccount(true);
    try {
      const result = await deleteAccount();

      if (result.success) {
        setMessage({
          type: "success",
          text: "Your account has been deleted successfully.",
        });
        window.location.href = "/";
      } else {
        setMessage({
          type: "error",
          text:
            result.message ||
            "Failed to delete account. Please try again or contact support.",
        });
      }
    } catch (error: any) {
      setMessage({
        type: "error",
        text:
          error?.message ||
          "An unexpected error occurred while deleting your account.",
      });
    } finally {
      setIsDeletingAccount(false);
      setShowDeleteConfirm(false);
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "password", label: "Password", icon: Lock },
    // { id: "notifications", label: "Notifications", icon: Bell },
    { id: "subscription", label: "Subscription", icon: CreditCard },
    { id: "danger", label: "Danger Zone", icon: Trash2 },
  ];

  return (
    <div className="flex min-h-screen bg-white">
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
        className={`flex-1 p-8 transition-all duration-300 ${
          isSidebarOpen && window.innerWidth >= 1024 ? "lg:ml-80" : ""
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Settings</h1>
            <p className="text-gray-600">
              Manage your account preferences and settings
            </p>
          </div>

          {message && (
            <div
              className={`mb-6 border-2 rounded-xl p-4 flex items-center gap-3 animate-slide-down ${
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

          <div className="flex flex-col lg:flex-row gap-6">
            <div className="lg:w-64 flex-shrink-0">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-2 space-y-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as SettingsTab)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      activeTab === tab.id
                        ? "bg-[var(--brand-primary)] text-white shadow-lg"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <tab.icon className="w-5 h-5" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
                {activeTab === "profile" && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                      Profile Information
                    </h2>

                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Profile Photo
                      </label>
                      <div className="flex items-center gap-4">
                        <img
                          src={imagePreview || user?.profile_picture}
                          alt="Profile"
                          className="w-20 h-20 rounded-full ring-4 ring-gray-200 object-cover"
                        />
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                          accept="image/*"
                          className="hidden"
                        />
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                        >
                          <Upload className="w-4 h-4" />
                          Upload Photo
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={profileData.name}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              name: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email Address
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            value={profileData.email}
                            readOnly
                            className="w-full px-4 py-3 bg-gray-100 border-2 border-gray-200 rounded-xl text-gray-600 cursor-not-allowed"
                          />
                          <div className="absolute inset-0 flex items-center justify-end pr-3 text-gray-400">
                            <span className="text-xs bg-white px-2 py-0.5 rounded-md">
                              Cannot be changed
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Phone
                        </label>
                        <input
                          type="text"
                          value={profileData.phone}
                          onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Age
                        </label>
                        <input
                          type="number"
                          value={profileData.age}
                          onChange={(e) => setProfileData({ ...profileData, age: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Gender
                        </label>
                        <select
                          value={profileData.gender}
                          onChange={(e) => setProfileData({ ...profileData, gender: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        >
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Marital Status
                        </label>
                        <select
                          value={profileData.marital_status}
                          onChange={(e) => setProfileData({ ...profileData, marital_status: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        >
                          <option>Single</option>
                          <option>Married</option>
                          <option>Divorced</option>
                          <option>Widowed</option>
                        </select>
                      </div> */}
                    </div>

                    {/* <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        About
                      </label>
                      <textarea
                        value={profileData.about}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            about: e.target.value,
                          })
                        }
                        rows={4}
                        className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                      />
                    </div> */}

                    <div className="flex gap-3">
                      <button
                        onClick={handleSaveProfile}
                        disabled={isLoading}
                        className="px-6 py-3 bg-[var(--brand-primary)] text-white font-semibold rounded-xl hover:bg-[#e54e42] hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isLoading ? "Saving..." : "Save Changes"}
                      </button>
                      <button className="px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "password" && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                      Change Password
                    </h2>

                    <div className="space-y-4 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Current Password
                        </label>
                        <input
                          type="password"
                          value={passwordData.current}
                          onChange={(e) =>
                            setPasswordData({
                              ...passwordData,
                              current: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          New Password
                        </label>
                        <input
                          type="password"
                          value={passwordData.new}
                          onChange={(e) =>
                            setPasswordData({
                              ...passwordData,
                              new: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          value={passwordData.confirm}
                          onChange={(e) =>
                            setPasswordData({
                              ...passwordData,
                              confirm: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 transition-all"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={handleSavePassword}
                        disabled={isPasswordLoading}
                        className="px-6 py-3 bg-[var(--brand-primary)] text-white font-semibold rounded-xl hover:bg-[#e54e42] hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isPasswordLoading ? "Updating..." : "Update Password"}
                      </button>
                      <button className="px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "notifications" && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                      Notification Preferences
                    </h2>

                    <div className="space-y-4 mb-6">
                      {[
                        {
                          key: "styleUpdates",
                          label: "Style Updates",
                          desc: "Get notified about new fashion trends and tips",
                        },
                        {
                          key: "trendAlerts",
                          label: "Trend Alerts",
                          desc: "Real-time notifications about emerging trends",
                        },
                        {
                          key: "monthlyTips",
                          label: "Monthly Style Tips",
                          desc: "Receive a monthly digest of style advice",
                        },
                        {
                          key: "productRecommendations",
                          label: "Product Recommendations",
                          desc: "Personalized shopping suggestions",
                        },
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
                        >
                          <div>
                            <p className="font-medium text-gray-900">
                              {item.label}
                            </p>
                            <p className="text-sm text-gray-600">{item.desc}</p>
                          </div>
                          <button
                            onClick={() =>
                              setNotifications({
                                ...notifications,
                                [item.key]:
                                  !notifications[
                                    item.key as keyof typeof notifications
                                  ],
                              })
                            }
                            className={`relative w-12 h-6 rounded-full transition-colors ${
                              notifications[
                                item.key as keyof typeof notifications
                              ]
                                ? "bg-[var(--brand-primary)]"
                                : "bg-gray-300"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                                notifications[
                                  item.key as keyof typeof notifications
                                ]
                                  ? "translate-x-6"
                                  : ""
                              }`}
                            />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={handleSaveNotifications}
                      className="px-6 py-3 bg-[var(--brand-primary)] text-white font-semibold rounded-xl hover:bg-[#e54e42] hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                      Save Preferences
                    </button>
                  </div>
                )}

                {activeTab === "subscription" && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                      Subscription Management
                    </h2>

                    {loadingSubscription ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--brand-primary)]"></div>
                      </div>
                    ) : subscriptionData ? (
                      <div>
                        <div className="bg-gradient-to-br from-[var(--brand-primary)] to-[#e54e42] text-white rounded-2xl p-6 mb-6 shadow-lg">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <p className="text-white/80 text-sm mb-1">
                                Current Plan
                              </p>
                              <p className="text-3xl font-bold">
                                {subscriptionData.plans?.name || "Premium"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-4xl font-bold">
                                $
                                {selectedBillingCycle === "monthly"
                                  ? subscriptionData.plans?.price_monthly
                                  : subscriptionData.plans?.price_yearly}
                              </p>
                              <p className="text-white/80 text-sm">
                                /
                                {selectedBillingCycle === "monthly"
                                  ? "month"
                                  : "year"}
                              </p>
                            </div>
                          </div>

                          <div className="border-t border-white/20 pt-4 space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-white/80">Status</span>
                              <span className="font-semibold capitalize">
                                {subscriptionData.status}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/80">
                                Current Period Ends
                              </span>
                              <span className="font-semibold">
                                {new Date(
                                  subscriptionData.current_period_end
                                ).toLocaleDateString("en-US", {
                                  month: "long",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </span>
                            </div>
                            {subscriptionData.cancel_at && (
                              <div className="flex justify-between text-sm">
                                <span className="text-white/80">
                                  Cancels On
                                </span>
                                <span className="font-semibold text-yellow-300">
                                  {new Date(
                                    subscriptionData.cancel_at
                                  ).toLocaleDateString("en-US", {
                                    month: "long",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {subscriptionData.plans?.features && (
                          <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-6 mb-6">
                            <h3 className="font-bold text-gray-900 mb-3">
                              Plan Features
                            </h3>
                            <ul className="space-y-2">
                              {(Array.isArray(subscriptionData.plans.features)
                                ? subscriptionData.plans.features
                                : []
                              ).map((feature: string, index: number) => (
                                <li
                                  key={index}
                                  className="flex items-center gap-2 text-gray-700"
                                >
                                  <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                                  <span>{feature}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex gap-3">
                          <button
                            onClick={handleManageSubscription}
                            disabled={loadingSubscription}
                            className="px-6 py-3 bg-[var(--brand-primary)] text-white font-semibold rounded-xl hover:bg-[#e54e42] hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Manage Subscription
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
                          <p className="text-blue-800 font-medium mb-2">
                            No Active Subscription
                          </p>
                          <p className="text-blue-600 text-sm">
                            Subscribe to a plan to unlock premium features and
                            personalized fashion advice.
                          </p>
                        </div>

                        {plans.length > 0 && (
                          <div>
                            <div className="flex items-center justify-between mb-6">
                              <h3 className="text-xl font-bold text-gray-900">
                                Available Plans
                              </h3>
                              <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                                <button
                                  onClick={() =>
                                    setSelectedBillingCycle("monthly")
                                  }
                                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                    selectedBillingCycle === "monthly"
                                      ? "bg-white text-gray-900 shadow"
                                      : "text-gray-600 hover:text-gray-900"
                                  }`}
                                >
                                  Monthly
                                </button>
                                <button
                                  onClick={() =>
                                    setSelectedBillingCycle("yearly")
                                  }
                                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                    selectedBillingCycle === "yearly"
                                      ? "bg-white text-gray-900 shadow"
                                      : "text-gray-600 hover:text-gray-900"
                                  }`}
                                >
                                  Yearly
                                  <span className="ml-1 text-xs text-green-600">
                                    Save 20%
                                  </span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {plans.map((plan) => (
                                <div
                                  key={plan.id}
                                  className="bg-white border-2 border-gray-200 rounded-xl p-6 hover:border-[var(--brand-primary)] hover:shadow-lg transition-all"
                                >
                                  <h4 className="text-xl font-bold text-gray-900 mb-2">
                                    {plan.name}
                                  </h4>
                                  <p className="text-gray-600 text-sm mb-4">
                                    {plan.description}
                                  </p>
                                  <div className="mb-4">
                                    <span className="text-4xl font-bold text-[var(--brand-primary)]">
                                      $
                                      {selectedBillingCycle === "monthly"
                                        ? plan.price_monthly
                                        : plan.price_yearly}
                                    </span>
                                    <span className="text-gray-600 ml-2">
                                      /
                                      {selectedBillingCycle === "monthly"
                                        ? "month"
                                        : "year"}
                                    </span>
                                  </div>
                                  {plan.features && (
                                    <ul className="space-y-2 mb-6">
                                      {(Array.isArray(plan.features)
                                        ? plan.features
                                        : []
                                      ).map(
                                        (feature: string, index: number) => (
                                          <li
                                            key={index}
                                            className="flex items-center gap-2 text-sm text-gray-700"
                                          >
                                            <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
                                            <span>{feature}</span>
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  )}
                                  <button
                                    onClick={() => handleSubscribe(plan.id)}
                                    disabled={loadingSubscription}
                                    className="w-full px-6 py-3 bg-[var(--brand-primary)] text-white font-semibold rounded-xl hover:bg-[#e54e42] hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {loadingSubscription
                                      ? "Processing..."
                                      : "Subscribe Now"}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "danger" && (
                  <div>
                    <h2 className="text-2xl font-bold text-red-600 mb-6">
                      Danger Zone
                    </h2>

                    <div className="border-2 border-red-200 rounded-xl p-6 bg-red-50">
                      <h3 className="text-lg font-bold text-gray-900 mb-2">
                        Delete Account
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Once you delete your account, there is no going back.
                        This action cannot be undone and will permanently delete
                        all your data, conversations, and preferences.
                      </p>

                      <button
                        onClick={() => setShowDeleteConfirm(true)}
                        disabled={isDeletingAccount}
                        className="px-6 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isDeletingAccount
                          ? "Deleting..."
                          : "Delete My Account"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-2xl shadow-2xl border border-red-200 max-w-md w-full mx-4 p-6 animate-slide-down">
              <div className="flex items-start gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-bold">
                  !
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    Confirm Account Deletion
                  </h3>
                  <p className="text-sm text-gray-600">
                    This will permanently delete your account, all
                    conversations, profile information, subscription data, and
                    any other associated content. This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="bg-red-50 border border-red-100 rounded-xl p-3 mb-4">
                <p className="text-xs text-red-700">
                  If you just want to clear your conversations or change your
                  subscription, you can do that from the Conversations sidebar
                  or Subscription tab instead of deleting your entire account.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeletingAccount}
                  className="px-5 py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  disabled={isDeletingAccount}
                  className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDeletingAccount ? "Deleting..." : "Yes, delete my account"}
                </button>
              </div>
            </div>
          </div>
        )}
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
