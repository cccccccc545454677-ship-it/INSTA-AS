import { useMemo, useState, useEffect, useRef } from "react";
import styles from "./_index.module.css";
import { FlootLoginButton } from "../components/FlootLoginButton";
import { Bookmark, Heart, MessageCircle, Home, Search, PlusSquare, Clapperboard, UserRound, Settings, ShieldCheck, Users, FileImage, Radio, Bell, SlidersHorizontal, Sun, Moon, Palette, Sparkles, ChartNoAxesCombined, Camera, Archive, QrCode, WandSparkles, ShieldAlert, FileText, UsersRound, Share2 } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { PasswordRegisterForm } from "../components/PasswordRegisterForm";
import { postDrafts } from "../endpoints/drafts_POST.schema";
import { getDrafts } from "../endpoints/drafts_GET.schema";
import { getArchivedPosts } from "../endpoints/archive_GET.schema";
import { updatePostArchive } from "../endpoints/archive_POST.schema";
import { getCloseFriends } from "../endpoints/close-friends_GET.schema";
import { updateCloseFriend } from "../endpoints/close-friends_POST.schema";
import { getSafetyData } from "../endpoints/safety_GET.schema";
import { updateSafety } from "../endpoints/safety_POST.schema";
import { getPublicProfile } from "../endpoints/public-profile_GET.schema";
import { startPostUpload } from "../endpoints/uploads/start_POST.schema";
import { publishPost } from "../endpoints/posts_POST.schema";
import { getFeed } from "../endpoints/posts_GET.schema";
import { deletePost } from "../endpoints/post-delete_POST.schema";
import { deleteAccount } from "../endpoints/account-delete_POST.schema";
import { updatePostLike } from "../endpoints/post-likes_POST.schema";
import { getComments, type CommentItem } from "../endpoints/comments_GET.schema";
import { createComment } from "../endpoints/comments_POST.schema";
import { getMessages, type MessageContact, type DirectMessage } from "../endpoints/messages_GET.schema";
import { sendMessage } from "../endpoints/messages_POST.schema";
import { getStories, type StoryItem } from "../endpoints/stories_GET.schema";
import { publishStory } from "../endpoints/stories_POST.schema";
import { getNotifications, type NotificationItem } from "../endpoints/notifications_GET.schema";
import { markNotificationsRead } from "../endpoints/notifications-read_POST.schema";
import { searchUsers, type SearchUser } from "../endpoints/users-search_GET.schema";
import { updateFollow } from "../endpoints/follow_POST.schema";
import { getRelationships, type RelationshipUser } from "../endpoints/relationships_GET.schema";
import { updateProfile } from "../endpoints/profile-update_POST.schema";
import { startDraftUpload } from "../endpoints/drafts/uploads/start_POST.schema";
import { getAdminStats, type AdminStats } from "../endpoints/admin-stats_GET.schema";
import { getAdminUsers, type AdminUser } from "../endpoints/admin-users_GET.schema";
import { setAdminUserBlock } from "../endpoints/admin-user-block_POST.schema";
import { getAdminReports, type AdminReport } from "../endpoints/admin-reports_GET.schema";
import { updateAdminReportStatus } from "../endpoints/admin-report-status_POST.schema";
import { getAdminPosts, type AdminPost } from "../endpoints/admin-posts_GET.schema";
import { adminDeletePost } from "../endpoints/admin-post-delete_POST.schema";
import { adminDeleteUser } from "../endpoints/admin-user-delete_POST.schema";
import { uploadFile } from "@floot/upload";

type View = "home" | "search" | "create" | "live" | "messages" | "notifications" | "profile" | "settings" | "admin" | "login" | "archive" | "drafts" | "closeFriends" | "qr" | "effects" | "safety";
const people = [
  { name: "sara.design", initials: "S", tone: "rose", live: false },
  { name: "armin.photo", initials: "A", tone: "blue", live: true },
  { name: "niloofar", initials: "N", tone: "gold", live: false },
  { name: "reza.travels", initials: "R", tone: "green", live: false },
  { name: "mina.art", initials: "M", tone: "violet", live: false },
  { name: "darya.music", initials: "D", tone: "blue", live: false },
];
const posts = [
  { id: 1, user: "sara.design", initials: "S", tone: "rose", place: "تهران", caption: "یک روز آرام، یک فنجان قهوه و کمی رنگ برای ادامه راه. ☕", likes: 2400, comments: 86, art: "sunset", time: "۲ ساعت پیش" },
  { id: 2, user: "armin.photo", initials: "A", tone: "blue", place: "کرمانشاه", caption: "نور خوب همیشه داستان خودش را تعریف می‌کند.", likes: 1800, comments: 42, art: "mountain", time: "۵ ساعت پیش" },
  { id: 3, user: "mina.art", initials: "M", tone: "violet", place: "استودیو", caption: "چند طرح تازه از دفتر طراحی من. کدام را بیشتر دوست دارید؟", likes: 986, comments: 31, art: "flowers", time: "دیروز" },
];
const nav: { id: View; label: string; icon: string }[] = [
  { id: "home", label: "خانه", icon: "home" }, { id: "search", label: "جست‌وجو", icon: "search" },
  { id: "create", label: "ایجاد پست", icon: "create" }, { id: "live", label: "ریلز", icon: "reels" },
  { id: "profile", label: "پروفایل", icon: "profile" },
];
const navIcon = (name: string, size = 23) => {
  const common = { size, strokeWidth: 1.8 };
  if (name === "home") return <Home {...common} />;
  if (name === "search") return <Search {...common} />;
  if (name === "create") return <PlusSquare {...common} />;
  if (name === "reels") return <Clapperboard {...common} />;
  return <UserRound {...common} />;
};

// Bake image filters into the uploaded image so the published file matches
// the preview. Video filters remain live previews until a reliable mobile
// video encoder is available across supported browsers.
const prepareMediaFile = async (file: File, mediaType: "image" | "video", filter: string): Promise<File> => {
  if (mediaType !== "image" || !filter || filter === "none") return file;
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = sourceUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("پردازش تصویر در این گوشی پشتیبانی نمی‌شود.");
    context.filter = filter;
    context.drawImage(image, 0, 0);
    const outputType = ["image/jpeg", "image/png", "image/webp"].includes(file.type) ? file.type : "image/jpeg";
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("ذخیره افکت روی تصویر انجام نشد.")), outputType, 0.92));
    const extension = outputType === "image/png" ? "png" : outputType === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "instaas-photo";
    return new File([blob], `${baseName}-edited.${extension}`, { type: outputType, lastModified: Date.now() });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
};

export default function HomePage() {
  const { authState } = useAuth();
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);
  const [cameraPreviewActive, setCameraPreviewActive] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [view, setView] = useState<View>("home");
  const [liked, setLiked] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [followBusy, setFollowBusy] = useState<number[]>([]);
  const [relationshipTab, setRelationshipTab] = useState<"followers"|"following">("followers");
  const [relationshipUsers, setRelationshipUsers] = useState<{followers:RelationshipUser[];following:RelationshipUser[];followerCount:number;followingCount:number}>({followers:[],following:[],followerCount:0,followingCount:0});
  const [relationshipsLoading, setRelationshipsLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [story, setStory] = useState("");
  const [feedTab, setFeedTab] = useState("برای شما");
  const [caption, setCaption] = useState("");
  const [postType, setPostType] = useState("پست");
  const [previewName, setPreviewName] = useState("");
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState("");
  const [mediaKind, setMediaKind] = useState<"image" | "video" | "">("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [publishBusy, setPublishBusy] = useState(false);
  const [createdPosts, setCreatedPosts] = useState<Array<{id:string;caption:string;mediaUrl:string;mediaType:string;createdAt:Date}>>([]);
  const [feedPosts, setFeedPosts] = useState<Array<{id:string;caption:string;mediaUrl:string;mediaType:string;createdAt:Date;user:string;displayName:string;likeCount:number;likedByMe:boolean;isMine:boolean}>>([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [likeBusy, setLikeBusy] = useState<string[]>([]);
  const [openComments, setOpenComments] = useState<string[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentBusy, setCommentBusy] = useState<string[]>([]);
  useEffect(() => {
    if (authState.type !== "authenticated") { setFeedPosts([]); return; }
    let active = true;
    setFeedLoading(true);
    getFeed().then(result => { if (active) setFeedPosts(result.posts); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت فید انجام نشد."); })
      .finally(() => { if (active) setFeedLoading(false); });
    return () => { active = false; };
  }, [authState]);
  const [selectedEffect, setSelectedEffect] = useState("بدون افکت");
  const effectFilters: Record<string,string> = {"بدون افکت":"none","Glow":"brightness(1.12) saturate(1.2)","Vintage":"sepia(.55) contrast(.9)","Dreamy":"brightness(1.12) blur(.4px) saturate(1.15)","Blur":"blur(1.5px)","B&W":"grayscale(1)","Neon":"saturate(1.8) contrast(1.15) hue-rotate(18deg)"};
  const [dark, setDark] = useState(() => typeof window !== "undefined" && localStorage.getItem("instaas-dark") === "true");
  const [theme, setTheme] = useState(() => typeof window !== "undefined" ? localStorage.getItem("instaas-theme") || "classic" : "classic");
  const [appLanguage, setAppLanguage] = useState<"fa"|"en">(() => typeof window !== "undefined" && localStorage.getItem("instaas-language") === "en" ? "en" : "fa");
  const tx = (fa: string, en: string) => appLanguage === "en" ? en : fa;
  const stopCameraPreview = () => {
    liveStreamRef.current?.getTracks().forEach(track => track.stop());
    liveStreamRef.current = null;
    if (liveVideoRef.current) liveVideoRef.current.srcObject = null;
    setCameraPreviewActive(false);
  };
  const startCameraPreview = async () => {
    if (cameraBusy || cameraPreviewActive) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice(tx("مرورگر گوشی اجازه دسترسی به دوربین را نمی‌دهد. از مرورگر به‌روز و اتصال امن استفاده کن.","This browser cannot access the camera. Use an updated browser over a secure connection."));
      return;
    }
    setCameraBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      liveStreamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        await liveVideoRef.current.play().catch(() => undefined);
      }
      setCameraPreviewActive(true);
      setNotice(tx("دوربین و میکروفون فعال شدند؛ این فقط پیش‌نمایش روی همین گوشی است و هنوز برای دیگران پخش نمی‌شود.","Camera and microphone are active. This is a local preview only; it is not being broadcast to other users."));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tx("دسترسی به دوربین یا میکروفون انجام نشد.","Could not access the camera or microphone."));
    } finally {
      setCameraBusy(false);
    }
  };
  useEffect(() => {
    if (!cameraPreviewActive || !liveVideoRef.current || !liveStreamRef.current) return;
    liveVideoRef.current.srcObject = liveStreamRef.current;
    void liveVideoRef.current.play().catch(() => undefined);
  }, [cameraPreviewActive]);
  useEffect(() => () => { liveStreamRef.current?.getTracks().forEach(track => track.stop()); }, []);
  useEffect(() => { localStorage.setItem("instaas-dark", String(dark)); }, [dark]);
  useEffect(() => { localStorage.setItem("instaas-theme", theme); }, [theme]);
  useEffect(() => { localStorage.setItem("instaas-language", appLanguage); document.documentElement.lang = appLanguage; document.documentElement.dir = appLanguage === "fa" ? "rtl" : "ltr"; }, [appLanguage]);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageContacts, setMessageContacts] = useState<MessageContact[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [selectedChat, setSelectedChat] = useState<number | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageSending, setMessageSending] = useState(false);
  const [storyItems, setStoryItems] = useState<StoryItem[]>([]);
  const [notificationItems, setNotificationItems] = useState<NotificationItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [storyVisibility, setStoryVisibility] = useState<"public" | "close_friends">("public");
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string|null>(null);
  const [profileAvatarFile, setProfileAvatarFile] = useState<File|null>(null);
  const [profileIsPrivate, setProfileIsPrivate] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [adminStatsLoading, setAdminStatsLoading] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminUsersLoading, setAdminUsersLoading] = useState(false);
  const [adminUserQuery, setAdminUserQuery] = useState("");
  const [adminUserBusy, setAdminUserBusy] = useState<number[]>([]);
  const [adminReports, setAdminReports] = useState<AdminReport[]>([]);
  const [adminReportsLoading, setAdminReportsLoading] = useState(false);
  const [adminReportBusy, setAdminReportBusy] = useState<string[]>([]);
  const [adminPosts, setAdminPosts] = useState<AdminPost[]>([]);
  const [adminPostsLoading, setAdminPostsLoading] = useState(false);
  const [adminPostBusy, setAdminPostBusy] = useState<string[]>([]);
  useEffect(() => {
    if (view !== "profile" || authState.type !== "authenticated") return;
    let active=true; setRelationshipsLoading(true);
    getRelationships().then(result=>{if(active)setRelationshipUsers(result);})
      .catch(error=>{if(active)setNotice(error instanceof Error?error.message:"دریافت فهرست دنبال‌کنندگان انجام نشد.");})
      .finally(()=>{if(active)setRelationshipsLoading(false);});
    return ()=>{active=false;};
  },[view,authState.type]);
  useEffect(() => {
    if (view !== "admin" || authState.type !== "authenticated" || authState.user.role !== "admin") return;
    let active = true;
    setAdminStatsLoading(true);
    getAdminStats().then(result => { if (active) setAdminStats(result.stats); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت آمار مدیریت انجام نشد."); })
      .finally(() => { if (active) setAdminStatsLoading(false); });
    setAdminUsersLoading(true);
    getAdminUsers().then(result => { if (active) setAdminUsers(result.users); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت کاربران انجام نشد."); })
      .finally(() => { if (active) setAdminUsersLoading(false); });
    setAdminReportsLoading(true);
    getAdminReports().then(result => { if (active) setAdminReports(result.reports); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت گزارش‌ها انجام نشد."); })
      .finally(() => { if (active) setAdminReportsLoading(false); });
    setAdminPostsLoading(true);
    getAdminPosts().then(result => { if (active) setAdminPosts(result.posts); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت پست‌ها انجام نشد."); })
      .finally(() => { if (active) setAdminPostsLoading(false); });
    return () => { active = false; };
  }, [view, authState]);
  const [displayName, setDisplayName] = useState("حساب شما");
  const [bioText, setBioText] = useState("به صفحه شخصی من در INSTA AS خوش آمدید.");
  useEffect(() => {
    if(authState.type==="authenticated") {
      setDisplayName(authState.user.displayName || "حساب شما");
      setProfileAvatarUrl(authState.user.avatarUrl || null);
      getPublicProfile(authState.user.id).then(result=>setProfileIsPrivate(result.profile.isPrivate)).catch(()=>{});
    }
  },[authState]);
  const saveProfileChanges = async () => {
    if(profileSaving) return;
    setProfileSaving(true);
    try {
      let storageFilename:string|undefined;
      if(profileAvatarFile) {
        const uploaded=await uploadFile(profileAvatarFile,{start:file=>startPostUpload({name:file.name,type:file.type,size:file.size})});
        const {target,completed}=uploaded as unknown as {target:{storageFilename:string};completed?:{ok:boolean;error:{message:string}}|null};
        if(completed&&!completed.ok) throw new Error(completed.error.message);
        storageFilename=target.storageFilename;
      }
      const result=await updateProfile({displayName,bio:bioText,storageFilename,isPrivate:profileIsPrivate});
      setDisplayName(result.displayName);setBioText(result.bio);setProfileAvatarUrl(result.avatarUrl);setProfileIsPrivate(result.isPrivate);setProfileAvatarFile(null);setProfileEditing(false);
      setNotice("پروفایل با موفقیت ذخیره شد.");
    } catch(error) { setNotice(error instanceof Error?error.message:"ذخیره پروفایل انجام نشد."); }
    finally { setProfileSaving(false); }
  };
  const [draftItems, setDraftItems] = useState<Array<{id:string;caption:string;updatedAt:Date;mediaUrl:string|null;storageFilename:string|null;mediaType:"image"|"video"|null}>>([]);
  const [draftBusy, setDraftBusy] = useState(false);
  const [archivedPosts, setArchivedPosts] = useState<Array<{id:string;caption:string;mediaUrl:string;mediaType:string;archivedAt:Date|null;createdAt:Date}>>([]);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [closeFriendItems, setCloseFriendItems] = useState<Array<{userId:number;username:string;displayName:string}>>([]);
  const [closeFriendCandidates, setCloseFriendCandidates] = useState<Array<{userId:number;username:string;displayName:string}>>([]);
  const [closeFriendBusy, setCloseFriendBusy] = useState<number | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<Array<{userId:number;username:string;displayName:string}>>([]);
  const [safetyCandidates, setSafetyCandidates] = useState<Array<{userId:number;username:string;displayName:string}>>([]);
  const [safetyBusy, setSafetyBusy] = useState<number | null>(null);
  const [sharedProfile, setSharedProfile] = useState<{userId:number;username:string;displayName:string;bio:string;avatarUrl:string|null;postCount:number}|null>(null);
  const profileShareUrl = typeof window !== "undefined" && authState.type === "authenticated" ? `${window.location.origin}/?profile=${authState.user.id}` : "";
  useEffect(() => {
    if (typeof window === "undefined") return;
    const profileId = new URLSearchParams(window.location.search).get("profile");
    if (profileId && /^\d+$/.test(profileId)) getPublicProfile(Number(profileId)).then(result=>setSharedProfile(result.profile)).catch(error=>setNotice(error instanceof Error?error.message:"پروفایل دریافت نشد."));
  }, []);
  const shareProfile = async () => {
    if (!profileShareUrl) return;
    try {
      if (navigator.share) await navigator.share({title:"پروفایل INSTA AS",text:"پروفایل من در INSTA AS",url:profileShareUrl});
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(profileShareUrl); setNotice("پیوند پروفایل کپی شد."); }
      else setNotice(profileShareUrl);
    } catch { setNotice("اشتراک‌گذاری لغو شد."); }
  };
  useEffect(() => {
    if (view === "drafts" && authState.type === "authenticated") {
      getDrafts().then(result => setDraftItems(result.drafts)).catch(error => setNotice(error instanceof Error ? error.message : "دریافت پیش‌نویس‌ها ناموفق بود."));
    }
  }, [view, authState.type]);
  useEffect(() => {
    if (view === "safety" && authState.type === "authenticated") {
      Promise.all([getSafetyData(), getCloseFriends()]).then(([safety, users]) => {
        setBlockedUsers(safety.blocked);
        setSafetyCandidates(users.candidates);
      }).catch(error => setNotice(error instanceof Error ? error.message : "دریافت اطلاعات امنیتی ناموفق بود."));
    }
  }, [view, authState.type]);
  const safetyAction = async (userId: number, action: "block" | "unblock" | "report") => {
    setSafetyBusy(userId);
    try {
      if (action === "report") await updateSafety({ action, userId, reason: "رفتار یا محتوای نامناسب", details: "گزارش از بخش امنیت INSTA AS" });
      else await updateSafety({ action, userId });
      const result = await getSafetyData();
      setBlockedUsers(result.blocked);
      setNotice(action === "block" ? "کاربر مسدود شد." : action === "unblock" ? "مسدودسازی کاربر برداشته شد." : "گزارش برای بررسی ثبت شد.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "عملیات انجام نشد."); }
    finally { setSafetyBusy(null); }
  };
  useEffect(() => {
    if (view === "closeFriends" && authState.type === "authenticated") {
      getCloseFriends().then(result => { setCloseFriendItems(result.friends); setCloseFriendCandidates(result.candidates); }).catch(error => setNotice(error instanceof Error ? error.message : "دریافت دوستان نزدیک ناموفق بود."));
    }
  }, [view, authState.type]);
  const changeCloseFriend = async (friendId: number, add: boolean) => {
    setCloseFriendBusy(friendId);
    try {
      await updateCloseFriend({ friendId, add });
      const result = await getCloseFriends();
      setCloseFriendItems(result.friends);
      setCloseFriendCandidates(result.candidates);
      setNotice(add ? "به فهرست دوستان نزدیک اضافه شد." : "از فهرست دوستان نزدیک حذف شد.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "تغییر دوستان نزدیک انجام نشد."); }
    finally { setCloseFriendBusy(null); }
  };
  useEffect(() => {
    if (view === "archive" && authState.type === "authenticated") {
      getArchivedPosts().then(result => setArchivedPosts(result.posts)).catch(error => setNotice(error instanceof Error ? error.message : "دریافت آرشیو ناموفق بود."));
    }
  }, [view, authState.type]);
  useEffect(() => {
    if (view !== "messages" || authState.type !== "authenticated") return;
    let active = true;
    setMessagesLoading(true);
    getMessages().then(result => { if (active) setMessageContacts(result.contacts); })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت گفتگوها انجام نشد."); })
      .finally(() => { if (active) setMessagesLoading(false); });
    return () => { active = false; };
  }, [view, authState.type]);
  useEffect(() => {
    if (authState.type !== "authenticated") { setStoryItems([]); return; }
    getStories().then(result => setStoryItems(result.stories)).catch(error => setNotice(error instanceof Error ? error.message : "دریافت استوری‌ها انجام نشد."));
  }, [authState]);
  useEffect(() => {
    if (view !== "notifications" || authState.type !== "authenticated") return;
    let active = true;
    setNotificationsLoading(true);
    getNotifications().then(result => { if (active) { setNotificationItems(result.notifications); setUnreadNotifications(result.unreadCount); } })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "دریافت اعلان‌ها انجام نشد."); })
      .finally(() => { if (active) setNotificationsLoading(false); });
    return () => { active = false; };
  }, [view, authState]);
  useEffect(() => {
    if (view !== "search" || authState.type !== "authenticated") return;
    let active=true;
    const timer=window.setTimeout(()=>{
      setSearchLoading(true);
      searchUsers(query).then(result=>{if(active)setSearchResults(result.users);})
        .catch(error=>{if(active)setNotice(error instanceof Error?error.message:"جست‌وجوی کاربران انجام نشد.");})
        .finally(()=>{if(active)setSearchLoading(false);});
    },250);
    return ()=>{active=false;window.clearTimeout(timer);};
  },[view,query,authState]);
  const toggleRealFollow=async (person:SearchUser)=>{
    if(followBusy.includes(person.userId)) return;
    setFollowBusy(items=>[...items,person.userId]);
    try {
      const result=await updateFollow({followingId:person.userId,follow:!person.following});
      setSearchResults(items=>items.map(item=>item.userId===person.userId?{...item,following:result.following}:item));
      setNotice(result.following?`اکنون ${person.username} را دنبال می‌کنی.`:"دنبال‌کردن کاربر لغو شد.");
    } catch(error){setNotice(error instanceof Error?error.message:"عملیات دنبال‌کردن انجام نشد.");}
    finally{setFollowBusy(items=>items.filter(id=>id!==person.userId));}
  };
  const markAllNotificationsRead = async () => {
    try {
      await markNotificationsRead();
      setNotificationItems(items => items.map(item => ({ ...item, readAt: item.readAt || new Date() })));
      setUnreadNotifications(0);
      setNotice("همه اعلان‌ها خوانده شدند.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "به‌روزرسانی اعلان‌ها انجام نشد."); }
  };
  const openConversation = async (contact: MessageContact) => {
    setSelectedChat(contact.userId);
    setDirectMessages([]);
    setMessagesLoading(true);
    try { const result = await getMessages(contact.userId); setMessageContacts(result.contacts); setDirectMessages(result.messages); }
    catch (error) { setNotice(error instanceof Error ? error.message : "گفت‌وگو باز نشد."); }
    finally { setMessagesLoading(false); }
  };
  const submitDirectMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = messageDraft.trim();
    if (!body || selectedChat === null || messageSending) return;
    setMessageSending(true);
    try {
      const result = await sendMessage({ receiverId: selectedChat, body });
      setDirectMessages(items => [...items, result.message]);
      setMessageDraft("");
    } catch (error) { setNotice(error instanceof Error ? error.message : "ارسال پیام انجام نشد."); }
    finally { setMessageSending(false); }
  };
  const submitStory = async () => {
    if (!selectedFile || !mediaKind) { setNotice(tx("برای استوری یک عکس یا ویدئو انتخاب کن.","Choose a photo or video for your story.")); return; }
    setPublishBusy(true); setUploadProgress(0);
    try {
      const uploadFileWithEffect = await prepareMediaFile(selectedFile, mediaKind, effectFilters[selectedEffect] || "none");
      const uploaded = await uploadFile(uploadFileWithEffect, { start: file => startPostUpload({ name: file.name, type: file.type, size: file.size }), onProgress: progress => setUploadProgress(Math.round(progress.fraction * 100)) });
      const { target, completed } = uploaded as unknown as { target: { storageFilename: string }; completed?: { ok: boolean; error: { message: string } } | null };
      if (completed && !completed.ok) throw new Error(completed.error.message);
      await publishStory({ storageFilename: target.storageFilename, mediaType: mediaKind, visibility: storyVisibility });
      const refreshed = await getStories(); setStoryItems(refreshed.stories);
      setSelectedFile(null); setPreviewName(""); setMediaKind("");
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
      setMediaPreviewUrl(""); setNotice(tx("استوری منتشر شد و پس از ۲۴ ساعت منقضی می‌شود.","Your story was published and will expire after 24 hours.")); choose("home");
    } catch (error) { setNotice(error instanceof Error ? error.message : "انتشار استوری انجام نشد."); }
    finally { setPublishBusy(false); setUploadProgress(0); }
  };
  const restoreArchivedPost = async (postId: string) => {
    setArchiveBusy(true);
    try { await updatePostArchive({ postId, archived: false }); setArchivedPosts(items => items.filter(item => item.id !== postId)); setNotice("پست از آرشیو خارج شد."); }
    catch (error) { setNotice(error instanceof Error ? error.message : "خارج‌کردن از آرشیو انجام نشد."); }
    finally { setArchiveBusy(false); }
  };
  const submitPost = async () => {
    if (!selectedFile || !mediaKind) { setNotice(tx("اول یک عکس یا ویدئو از گالری انتخاب کن.","Choose a photo or video from your gallery first.")); return; }
    if (selectedFile.size > 100 * 1024 * 1024) { setNotice(tx("حجم فایل باید کمتر از ۱۰۰ مگابایت باشد.","File size must be under 100 MB.")); return; }
    setPublishBusy(true);
    setUploadProgress(0);
    try {
      const uploadFileWithEffect = await prepareMediaFile(selectedFile, mediaKind, effectFilters[selectedEffect] || "none");
      const uploadResult = await uploadFile(uploadFileWithEffect, {
        start: (file) => startPostUpload({ name: file.name, type: file.type, size: file.size }),
        onProgress: (progress) => setUploadProgress(Math.round(progress.fraction * 100)),
      });
      const { target, completed } = uploadResult as unknown as { target: { storageFilename: string }; completed?: { ok: boolean; error: { message: string } } | null };
      if (completed && !completed.ok) throw new Error(completed.error.message);
      const post = await publishPost({ storageFilename: target.storageFilename, caption, mediaType: mediaKind, visibility: "public" });
      setCreatedPosts(items => [post, ...items]);
      await getFeed().then(result => setFeedPosts(result.posts));
      setCaption("");
      setPreviewName("");
      setSelectedFile(null);
      setMediaKind("");
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
      setMediaPreviewUrl("");
      setNotice(tx("پست با موفقیت منتشر شد.","Your post was published successfully."));
      choose("home");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "انتشار پست انجام نشد.");
    } finally { setPublishBusy(false); setUploadProgress(0); }
  };
  const savePostDraft = async () => {
    if (!caption.trim() && !selectedFile) { setNotice(tx("برای پیش‌نویس، متن یا یک عکس/ویدئو انتخاب کن.","Add text or choose a photo/video for your draft.")); return; }
    setDraftBusy(true); setUploadProgress(0);
    try {
      let storageFilename: string | undefined;
      if (selectedFile && mediaKind) {
        if (selectedFile.size > 100 * 1024 * 1024) throw new Error("حجم فایل باید کمتر از ۱۰۰ مگابایت باشد.");
        const uploadFileWithEffect = await prepareMediaFile(selectedFile, mediaKind, effectFilters[selectedEffect] || "none");
        const uploaded = await uploadFile(uploadFileWithEffect, { start: file => startDraftUpload({ name: file.name, type: file.type, size: file.size }), onProgress: progress => setUploadProgress(Math.round(progress.fraction * 100)) });
        const { target, completed } = uploaded as unknown as { target: { storageFilename: string }; completed?: { ok: boolean; error: { message: string } } | null };
        if (completed && !completed.ok) throw new Error(completed.error.message);
        storageFilename = target.storageFilename;
      }
      await postDrafts({ caption, ...(storageFilename && mediaKind ? { storageFilename, mediaType: mediaKind } : {}) });
      setCaption(""); setPreviewName(""); setSelectedFile(null); setMediaKind("");
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
      setMediaPreviewUrl("");
      const refreshed = await getDrafts(); setDraftItems(refreshed.drafts);
      setNotice(tx("پیش‌نویس همراه با فایل رسانه ذخیره شد.","Draft saved with its media file.")); choose("drafts");
    } catch (error) { setNotice(error instanceof Error ? error.message : "ذخیره پیش‌نویس انجام نشد."); }
    finally { setDraftBusy(false); setUploadProgress(0); }
  };
  const publishSavedDraft = async (draft: typeof draftItems[number]) => {
    if (!draft.storageFilename || !draft.mediaType) { setCaption(draft.caption); setNotice("متن پیش‌نویس به بخش ایجاد پست منتقل شد. فایل رسانه‌ای ندارد."); choose("create"); return; }
    setPublishBusy(true);
    try {
      if(!draft.mediaUrl) throw new Error("لینک امن فایل پیش‌نویس در دسترس نیست؛ دوباره فهرست پیش‌نویس‌ها را باز کن.");
      const draftResponse=await fetch(draft.mediaUrl,{cache:"no-store"});
      if(!draftResponse.ok) throw new Error("دریافت فایل خصوصی پیش‌نویس انجام نشد.");
      const blob=await draftResponse.blob();
      const file=new File([blob],`draft-${draft.id}.${draft.mediaType==="image"?"jpg":"mp4"}`,{type:blob.type|| (draft.mediaType==="image"?"image/jpeg":"video/mp4")});
      const uploaded=await uploadFile(file,{start:f=>startPostUpload({name:f.name,type:f.type,size:f.size})});
      const {target,completed}=uploaded as unknown as {target:{storageFilename:string};completed?:{ok:boolean;error:{message:string}}|null};
      if(completed&&!completed.ok) throw new Error(completed.error.message);
      await publishPost({ storageFilename: target.storageFilename, caption: draft.caption, mediaType: draft.mediaType, visibility: "public" });
      const [feed, drafts] = await Promise.all([getFeed(), getDrafts()]);
      setFeedPosts(feed.posts); setDraftItems(drafts.drafts); setNotice("پست از پیش‌نویس منتشر شد."); choose("home");
    } catch (error) { setNotice(error instanceof Error ? error.message : "انتشار پیش‌نویس انجام نشد."); }
    finally { setPublishBusy(false); }
  };
  const filteredPeople = useMemo(() => people.filter(p => p.name.toLowerCase().includes(query.toLowerCase())), [query]);
  const toggleFollow = (name: string) => setFollowing(v => v.includes(name) ? v.filter(x => x !== name) : [...v, name]);
  const choose = (id: View) => { setView(id); setNotice(""); setStory(""); };
  const toggleLike = (id: number) => setLiked(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]);
  const toggleSave = (id: number) => setSaved(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]);
  const toggleFeedLike = async (postId: string) => {
    const post = feedPosts.find(item => item.id === postId);
    if (!post || likeBusy.includes(postId)) return;
    setLikeBusy(items => [...items, postId]);
    try {
      const result = await updatePostLike({ postId, liked: !post.likedByMe });
      setFeedPosts(items => items.map(item => item.id === postId ? { ...item, likeCount: result.likeCount, likedByMe: result.likedByMe } : item));
    } catch (error) { setNotice(error instanceof Error ? error.message : "ثبت پسند انجام نشد."); }
    finally { setLikeBusy(items => items.filter(id => id !== postId)); }
  };
  const removeOwnPost = async (postId: string) => {
    if (!window.confirm("این پست برای همیشه حذف شود؟ این کار قابل بازگشت نیست.")) return;
    try {
      await deletePost({ postId });
      setFeedPosts(items => items.filter(item => item.id !== postId));
      setOpenComments(items => items.filter(id => id !== postId));
      setCommentsByPost(items => { const next = { ...items }; delete next[postId]; return next; });
      setNotice("پست با موفقیت حذف شد.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "حذف پست انجام نشد."); }
  };
  const toggleAdminUserBlock = async (person: AdminUser) => {
    const action = !person.isBlocked;
    if (!window.confirm(action ? `حساب ${person.displayName} مسدود شود؟` : `مسدودیت حساب ${person.displayName} برداشته شود؟`)) return;
    setAdminUserBusy(items => [...items, person.id]);
    try {
      const result = await setAdminUserBlock({ userId: person.id, blocked: action });
      setAdminUsers(items => items.map(item => item.id === person.id ? { ...item, isBlocked: result.blocked } : item));
      setNotice(result.blocked ? "حساب کاربر مسدود شد." : "مسدودیت حساب برداشته شد.");
... (output capped at 40000 chars — continue with read_file path: "pages/_index.tsx" offset: 538)

