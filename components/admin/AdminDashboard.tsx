"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  FolderKanban,
  Inbox,
  KeyRound,
  LogOut,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { Mark } from "@/components/Mark";
import {
  ACTIVITY_CATEGORIES,
  CREATIVE_CATEGORIES,
  PAPER_CATEGORIES,
  type AcademicPaper,
  type ActivityCategory,
  type ActivityPost,
  type Certificate,
  type CreativeCategory,
  type CreativeWork,
  type MessageItem,
  type PaperCategory,
  type ProfileData,
  type Project,
} from "@/lib/types";
import { ActivityEditorModal } from "./ActivityEditorModal";
import { GalleryEditorModal } from "./GalleryEditorModal";
import { compressImageForUpload } from "./imageCompress";
import { ProjectEditorModal } from "./ProjectEditorModal";
import s from "./Admin.module.css";

type TabId = "projects" | "gallery" | "activities" | "papers" | "profile" | "certificates" | "messages" | "security";

type Props = {
  adminEmail: string;
  initialProjects: Project[];
  initialGallery: CreativeWork[];
  initialActivities: ActivityPost[];
  initialPapers: AcademicPaper[];
  initialProfile: ProfileData;
  initialCertificates: Certificate[];
  initialMessages: MessageItem[];
};

export function AdminDashboard({
  adminEmail,
  initialProjects,
  initialGallery,
  initialActivities,
  initialPapers,
  initialProfile,
  initialCertificates,
  initialMessages,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("projects");
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [gallery, setGallery] = useState<CreativeWork[]>(initialGallery);
  const [activities, setActivities] = useState<ActivityPost[]>(initialActivities);
  const [papers, setPapers] = useState<AcademicPaper[]>(initialPapers);
  const [profile, setProfile] = useState<ProfileData>(initialProfile);
  const [certificates, setCertificates] = useState<Certificate[]>(initialCertificates);
  const [messages, setMessages] = useState<MessageItem[]>(initialMessages);
  const [currentAdminEmail, setCurrentAdminEmail] = useState(adminEmail);

  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  // Projects filter & editor state
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [editingProject, setEditingProject] = useState<Project | null | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Gallery filter & editor state
  const [galleryCatFilter, setGalleryCatFilter] = useState<"all" | CreativeCategory>("all");
  const [editingWork, setEditingWork] = useState<CreativeWork | null | undefined>(undefined);
  const [confirmDeleteWorkId, setConfirmDeleteWorkId] = useState<string | null>(null);

  // Activities filter & editor state
  const [actCatFilter, setActCatFilter] = useState<"all" | ActivityCategory>("all");
  const [editingPost, setEditingPost] = useState<ActivityPost | null | undefined>(undefined);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Profile & CV state
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);

  // Certificate form state
  const [certTitle, setCertTitle] = useState("");
  const [certFrom, setCertFrom] = useState("");
  const [certWhen, setCertWhen] = useState("");
  const [certLink, setCertLink] = useState("");
  const [certImage, setCertImage] = useState<{ src: string; width: number; height: number } | null>(null);
  const [uploadingCertImg, setUploadingCertImg] = useState(false);
  const [savingCert, setSavingCert] = useState(false);

  // Essay & KTI cover-only form state
  const [paperTitle, setPaperTitle] = useState("");
  const [paperCategory, setPaperCategory] = useState<PaperCategory>("Essay");
  const [paperEvent, setPaperEvent] = useState("");
  const [paperBadge, setPaperBadge] = useState("");
  const [paperAuthors, setPaperAuthors] = useState("Abdul Rasyid Fadhilah Hanan");
  const [paperYear, setPaperYear] = useState("2026");
  const [paperSummary, setPaperSummary] = useState("");
  const [paperCover, setPaperCover] = useState<{ src: string; width: number; height: number } | null>(null);
  const [uploadingPaperCover, setUploadingPaperCover] = useState(false);
  const [savingPaper, setSavingPaper] = useState(false);

  // Security form state
  const [secEmail, setSecEmail] = useState(adminEmail);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingSec, setSavingSec] = useState(false);

  const unreadCount = useMemo(() => messages.filter((m) => !m.isRead).length, [messages]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter === "published" && !p.published) return false;
      if (statusFilter === "draft" && p.published) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.kind.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.stack.some((st) => st.toLowerCase().includes(q))
      );
    });
  }, [projects, query, statusFilter]);

  const filteredGallery = useMemo(
    () => (galleryCatFilter === "all" ? gallery : gallery.filter((g) => g.category === galleryCatFilter)),
    [gallery, galleryCatFilter],
  );

  const filteredActivities = useMemo(
    () => (actCatFilter === "all" ? activities : activities.filter((a) => a.category === actCatFilter)),
    [activities, actCatFilter],
  );

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const showNotice = (tone: "ok" | "err", text: string) => {
    setNotice({ tone, text });
  };

  const selectTab = (next: TabId) => {
    setTab(next);
    setNotice(null);
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  // --- Project actions ---
  const handleTogglePublished = async (proj: Project) => {
    const nextPublished = !proj.published;
    const res = await fetch(`/api/projects/${proj.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: nextPublished }),
    });
    if (!res.ok) {
      showNotice("err", `Could not update ${proj.title}.`);
      return;
    }
    const data = (await res.json()) as { project: Project };
    setProjects((prev) => prev.map((p) => (p.id === proj.id ? data.project : p)));
    showNotice("ok", `${proj.title} is now ${nextPublished ? "published" : "hidden as draft"}.`);
  };

  const handleMoveProject = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= projects.length) return;
    const a = projects[index];
    const b = projects[target];
    const nextOrderA = b.order === a.order ? target : b.order;
    const nextOrderB = b.order === a.order ? index : a.order;

    const [resA, resB] = await Promise.all([
      fetch(`/api/projects/${a.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: nextOrderA }),
      }),
      fetch(`/api/projects/${b.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: nextOrderB }),
      }),
    ]);

    if (!resA.ok || !resB.ok) {
      showNotice("err", "Could not reorder projects.");
      return;
    }

    const updated = [...projects];
    updated[index] = { ...a, order: nextOrderA };
    updated[target] = { ...b, order: nextOrderB };
    updated.sort((x, y) => x.order - y.order);
    setProjects(updated);
    showNotice("ok", `Moved ${a.title} ${direction === -1 ? "up" : "down"} in the stack.`);
  };

  const handleDeleteProject = async (proj: Project) => {
    const res = await fetch(`/api/projects/${proj.id}`, { method: "DELETE" });
    if (!res.ok) {
      showNotice("err", `Could not delete ${proj.title}.`);
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== proj.id));
    setConfirmDeleteId(null);
    showNotice("ok", `Deleted ${proj.title}.`);
  };

  // --- Gallery actions ---
  const handleToggleGalleryPublished = async (work: CreativeWork) => {
    const res = await fetch(`/api/gallery/${work.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !work.published }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { item: CreativeWork };
    setGallery((prev) => prev.map((g) => (g.id === work.id ? data.item : g)));
    showNotice("ok", `${work.title} is now ${data.item.published ? "published" : "hidden as draft"}.`);
  };

  const handleDeleteWork = async (work: CreativeWork) => {
    const res = await fetch(`/api/gallery/${work.id}`, { method: "DELETE" });
    if (!res.ok) {
      showNotice("err", `Could not delete ${work.title}.`);
      return;
    }
    setGallery((prev) => prev.filter((g) => g.id !== work.id));
    setConfirmDeleteWorkId(null);
    showNotice("ok", `Deleted "${work.title}" from Karya.`);
  };

  // --- Activity actions ---
  const handleToggleActivityPublished = async (post: ActivityPost) => {
    const res = await fetch(`/api/activities/${post.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !post.published }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { post: ActivityPost };
    setActivities((prev) => prev.map((a) => (a.id === post.id ? data.post : a)));
    showNotice("ok", `${post.title} is now ${data.post.published ? "published" : "hidden as draft"}.`);
  };

  const handleDeletePost = async (post: ActivityPost) => {
    const res = await fetch(`/api/activities/${post.id}`, { method: "DELETE" });
    if (!res.ok) {
      showNotice("err", `Could not delete post.`);
      return;
    }
    setActivities((prev) => prev.filter((a) => a.id !== post.id));
    setConfirmDeletePostId(null);
    showNotice("ok", `Deleted activity post "${post.title}".`);
  };

  // --- Profile & CV actions ---
  const handleCvUpload = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      showNotice("err", "Please select a PDF file for your CV.");
      return;
    }
    setUploadingCv(true);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const upRes = await fetch("/api/upload", { method: "POST", body: form });
      const upData = (await upRes.json()) as { ok?: boolean; url?: string; error?: string };
      if (!upRes.ok || !upData.url) {
        throw new Error(upData.error || "CV upload failed.");
      }
      const saveRes = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvUrl: upData.url }),
      });
      const saveData = (await saveRes.json()) as { profile?: ProfileData; error?: string };
      if (!saveRes.ok || !saveData.profile) {
        throw new Error(saveData.error || "Uploaded file, but failed to update CV link.");
      }
      setProfile(saveData.profile);
      showNotice("ok", "New CV PDF uploaded and linked across Hero, About, Header, and Footer.");
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Could not upload CV.");
    } finally {
      setUploadingCv(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = (await res.json()) as { profile?: ProfileData; error?: string };
      if (!res.ok || !data.profile) {
        showNotice("err", data.error || "Could not save profile.");
      } else {
        setProfile(data.profile);
        showNotice("ok", "Profile and contact links updated on the live portfolio.");
      }
    } catch {
      showNotice("err", "Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // --- Certificate actions ---
  const handleCertImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCertImg(true);
    setNotice(null);
    try {
      const compressed = await compressImageForUpload(file, 1600, 0.86);
      const form = new FormData();
      form.append("file", compressed.file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Image upload failed.");
      setCertImage({ src: data.url, width: compressed.width, height: compressed.height });
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Could not upload certificate image.");
    } finally {
      setUploadingCertImg(false);
    }
  };

  const handleAddCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certFrom.trim() || !certWhen.trim()) {
      showNotice("err", "Enter title, issuer, and year.");
      return;
    }
    setSavingCert(true);
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: certTitle.trim(),
          from: certFrom.trim(),
          when: certWhen.trim(),
          link: certLink.trim() || undefined,
          image: certImage,
        }),
      });
      const data = (await res.json()) as { certificate?: Certificate; error?: string };
      if (!res.ok || !data.certificate) {
        showNotice("err", data.error || "Could not add certificate.");
      } else {
        setCertificates((prev) => [data.certificate!, ...prev]);
        setCertTitle("");
        setCertFrom("");
        setCertWhen("");
        setCertLink("");
        setCertImage(null);
        showNotice("ok", `Added "${data.certificate.title}" to Education & Honors.`);
      }
    } catch {
      showNotice("err", "Network error while saving certificate.");
    } finally {
      setSavingCert(false);
    }
  };

  const handleDeleteCertificate = async (id: string) => {
    const res = await fetch(`/api/certificates/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showNotice("err", "Could not delete certificate.");
      return;
    }
    setCertificates((prev) => prev.filter((c) => c.id !== id));
    showNotice("ok", "Certificate removed.");
  };

  // --- Essay & KTI cover-only actions ---
  const handlePaperCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPaperCover(true);
    setNotice(null);
    try {
      const compressed = await compressImageForUpload(file, 1100, 0.86);
      const form = new FormData();
      form.append("file", compressed.file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Cover upload failed.");
      setPaperCover({ src: data.url, width: compressed.width, height: compressed.height });
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Could not upload cover image.");
    } finally {
      setUploadingPaperCover(false);
    }
  };

  const handleAddPaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paperTitle.trim() || !paperEvent.trim() || !paperCover) {
      showNotice("err", "Title, competition/event, and cover image are required.");
      return;
    }
    setSavingPaper(true);
    try {
      const res = await fetch("/api/papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: paperTitle.trim(),
          category: paperCategory,
          event: paperEvent.trim(),
          badge: paperBadge.trim() || undefined,
          authors: paperAuthors.trim() || "Abdul Rasyid Fadhilah Hanan",
          year: paperYear.trim() || "2026",
          summary: paperSummary.trim(),
          cover: paperCover,
        }),
      });
      const data = (await res.json()) as { paper?: AcademicPaper; error?: string };
      if (!res.ok || !data.paper) {
        showNotice("err", data.error || "Could not add Essay / KTI.");
      } else {
        setPapers((prev) => [data.paper!, ...prev]);
        setPaperTitle("");
        setPaperEvent("");
        setPaperBadge("");
        setPaperSummary("");
        setPaperCover(null);
        showNotice("ok", `Added cover "${data.paper.title}" to Essay & KTI.`);
      }
    } catch {
      showNotice("err", "Network error while saving paper.");
    } finally {
      setSavingPaper(false);
    }
  };

  const handleTogglePaperPublished = async (item: AcademicPaper) => {
    const res = await fetch(`/api/papers/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !item.published }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { paper: AcademicPaper };
    setPapers((prev) => prev.map((p) => (p.id === item.id ? data.paper : p)));
    showNotice("ok", `"${item.title}" is now ${data.paper.published ? "published" : "hidden"}.`);
  };

  const handleDeletePaper = async (id: string) => {
    const res = await fetch(`/api/papers/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showNotice("err", "Could not remove Essay / KTI entry.");
      return;
    }
    setPapers((prev) => prev.filter((p) => p.id !== id));
    showNotice("ok", "Removed from Essay & KTI.");
  };

  // --- Message actions ---
  const handleToggleRead = async (msg: MessageItem) => {
    const nextRead = !msg.isRead;
    const res = await fetch(`/api/messages/${msg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead: nextRead }),
    });
    if (!res.ok) return;
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: nextRead } : m)));
  };

  const handleDeleteMessage = async (id: string) => {
    const res = await fetch(`/api/messages/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setMessages((prev) => prev.filter((m) => m.id !== id));
    showNotice("ok", "Message deleted.");
  };

  // --- Security action ---
  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showNotice("err", "Enter your current password to confirm changes.");
      return;
    }
    setSavingSec(true);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newEmail: secEmail.trim(),
          newPassword: newPassword || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; email?: string; error?: string };
      if (!res.ok || !data.ok) {
        showNotice("err", data.error || "Could not update credentials.");
      } else {
        setCurrentAdminEmail(data.email || secEmail);
        setCurrentPassword("");
        setNewPassword("");
        showNotice("ok", "Admin login credentials updated.");
      }
    } catch {
      showNotice("err", "Network error while updating credentials.");
    } finally {
      setSavingSec(false);
    }
  };

  return (
    <div className={`${s.shell} ${collapsed ? s.shellCollapsed : ""}`}>
      {/* Mobile Header */}
      <header className={s.mobileHeader}>
        <button
          ref={menuTriggerRef}
          type="button"
          className={s.iconBtn}
          aria-expanded={drawerOpen}
          aria-label="Open studio navigation"
          onClick={() => setDrawerOpen((prev) => !prev)}
        >
          {drawerOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
        <span className={s.brandTitle}>Portfolio Studio</span>
        <Link href="/" target="_blank" className={s.iconBtn} aria-label="Open live site">
          <ExternalLink size={18} />
        </Link>
      </header>

      {drawerOpen && (
        <div
          className={s.drawerBackdrop}
          onClick={() => {
            setDrawerOpen(false);
            menuTriggerRef.current?.focus();
          }}
        />
      )}

      {/* Navigation Rail */}
      <aside className={`${s.sidebar} ${drawerOpen ? s.sidebarOpen : ""}`} aria-label="Studio navigation">
        <div className={s.sideTop}>
          <Link href="/" className={s.brandMark} style={{ marginBottom: 0 }}>
            <Mark />
            {!collapsed && <span className={s.brandTitle}>Studio</span>}
          </Link>
          <button
            type="button"
            className={s.collapseBtn}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand navigation rail" : "Collapse navigation rail"}
            onClick={() => setCollapsed((prev) => !prev)}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div className={s.navGroup}>
            {!collapsed && <p className={s.navGroupLabel}>Content</p>}
            <div className={s.navList}>
              <button
                type="button"
                aria-current={tab === "projects" ? "page" : undefined}
                aria-label="Projects"
                title="Projects"
                className={`${s.navItem} ${tab === "projects" ? s.navItemActive : ""}`}
                onClick={() => selectTab("projects")}
              >
                <FolderKanban size={18} />
                {!collapsed && (
                  <>
                    <span>Projects</span>
                    <span className={s.navCount}>{projects.length}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-current={tab === "gallery" ? "page" : undefined}
                aria-label="Creative Works"
                title="Karya & Visual"
                className={`${s.navItem} ${tab === "gallery" ? s.navItemActive : ""}`}
                onClick={() => selectTab("gallery")}
              >
                <Palette size={18} />
                {!collapsed && (
                  <>
                    <span>Karya &amp; Visual</span>
                    <span className={s.navCount}>{gallery.length}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-current={tab === "activities" ? "page" : undefined}
                aria-label="Activities"
                title="Postingan Kegiatan"
                className={`${s.navItem} ${tab === "activities" ? s.navItemActive : ""}`}
                onClick={() => selectTab("activities")}
              >
                <CalendarDays size={18} />
                {!collapsed && (
                  <>
                    <span>Kegiatan</span>
                    <span className={s.navCount}>{activities.length}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-current={tab === "papers" ? "page" : undefined}
                aria-label="Essay and KTI"
                title="Essay & KTI"
                className={`${s.navItem} ${tab === "papers" ? s.navItemActive : ""}`}
                onClick={() => selectTab("papers")}
              >
                <BookOpen size={18} />
                {!collapsed && (
                  <>
                    <span>Essay &amp; KTI</span>
                    <span className={s.navCount}>{papers.length}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-current={tab === "profile" ? "page" : undefined}
                aria-label="Profile and CV"
                title="Profile & CV"
                className={`${s.navItem} ${tab === "profile" ? s.navItemActive : ""}`}
                onClick={() => selectTab("profile")}
              >
                <UserRound size={18} />
                {!collapsed && <span>Profile &amp; CV</span>}
              </button>

              <button
                type="button"
                aria-current={tab === "certificates" ? "page" : undefined}
                aria-label="Certificates"
                title="Certificates"
                className={`${s.navItem} ${tab === "certificates" ? s.navItemActive : ""}`}
                onClick={() => selectTab("certificates")}
              >
                <Award size={18} />
                {!collapsed && (
                  <>
                    <span>Certificates</span>
                    <span className={s.navCount}>{certificates.length}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className={s.navGroup}>
            {!collapsed && <p className={s.navGroupLabel}>Inbox</p>}
            <div className={s.navList}>
              <button
                type="button"
                aria-current={tab === "messages" ? "page" : undefined}
                aria-label="Messages"
                title="Messages"
                className={`${s.navItem} ${tab === "messages" ? s.navItemActive : ""}`}
                onClick={() => selectTab("messages")}
              >
                <Inbox size={18} />
                {!collapsed && (
                  <>
                    <span>Messages</span>
                    {unreadCount > 0 && <span className={`${s.navCount} ${s.navCountAlert}`}>{unreadCount}</span>}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className={s.navGroup}>
            {!collapsed && <p className={s.navGroupLabel}>Account</p>}
            <div className={s.navList}>
              <button
                type="button"
                aria-current={tab === "security" ? "page" : undefined}
                aria-label="Security"
                title="Security"
                className={`${s.navItem} ${tab === "security" ? s.navItemActive : ""}`}
                onClick={() => selectTab("security")}
              >
                <KeyRound size={18} />
                {!collapsed && <span>Security</span>}
              </button>
            </div>
          </div>

          <div className={s.sideFooter}>
            <Link href="/" target="_blank" className={s.sideLink} title="View live portfolio">
              <ExternalLink size={17} />
              {!collapsed && <span>View live site</span>}
            </Link>
            <button type="button" onClick={handleLogout} className={s.sideLink} title="Sign out">
              <LogOut size={17} />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </nav>
      </aside>

      {/* Workspace */}
      <main id="main" className={s.main}>
        {notice && (
          <div
            className={`${s.banner} ${notice.tone === "ok" ? s.bannerSuccess : s.bannerError}`}
            role="status"
          >
            {notice.text}
          </div>
        )}

        {/* PROJECTS TAB */}
        {tab === "projects" && (
          <section aria-labelledby="tab-projects">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-projects" className={s.pageTitle}>
                  Projects
                </h1>
                <p className={s.pageLead}>
                  Upload screenshots, edit case studies, and control the card stack order on your homepage.
                </p>
              </div>
              <button type="button" className={s.btnPrimary} onClick={() => setEditingProject(null)}>
                <Plus size={17} />
                New project
              </button>
            </div>

            <div className={s.toolbar}>
              <div className={s.searchWrap}>
                <Search size={16} className={s.searchIcon} />
                <input
                  type="search"
                  aria-label="Filter projects"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title, stack, or category..."
                  className={s.searchInput}
                />
              </div>

              <div className={s.filterRow} role="group" aria-label="Filter by publish status">
                {(["all", "published", "draft"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`${s.filterChip} ${statusFilter === status ? s.filterChipActive : ""}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status === "all"
                      ? `All (${projects.length})`
                      : status === "published"
                        ? `Published (${projects.filter((p) => p.published).length})`
                        : `Drafts (${projects.filter((p) => !p.published).length})`}
                  </button>
                ))}
              </div>
            </div>

            {projects.length === 0 ? (
              <div className={s.emptyState}>
                <h2 className={s.emptyTitle}>No projects yet</h2>
                <p className={s.emptyBody}>
                  Add your first project with screenshots, tech stack, and card colors to display it in the homepage stack.
                </p>
                <button type="button" className={s.btnPrimary} onClick={() => setEditingProject(null)}>
                  <Plus size={17} />
                  Create first project
                </button>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className={s.emptyState}>
                <h2 className={s.emptyTitle}>No matching projects</h2>
                <p className={s.emptyBody}>
                  Nothing matches your current search or filter. Clear the filter to view all {projects.length} projects.
                </p>
                <button
                  type="button"
                  className={s.btnSecondary}
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("all");
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className={s.projectList}>
                {filteredProjects.map((proj) => {
                  const realIndex = projects.findIndex((p) => p.id === proj.id);
                  const cover = proj.shots[0];
                  return (
                    <div key={proj.id} className={s.projectRow}>
                      <div className={s.thumb} style={{ background: proj.look.bg, color: proj.look.fg }}>
                        {cover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={cover.src} alt={cover.alt} />
                        ) : (
                          <span>{proj.title.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      <div className={s.projectInfo}>
                        <div className={s.projectTitleLine}>
                          <span className={s.projectTitle}>{proj.title}</span>
                          <span className={`${s.statusTag} ${proj.published ? s.statusLive : s.statusDraft}`}>
                            {proj.published ? "Published" : "Draft"}
                          </span>
                          <span className={s.statusTag}>{proj.kind}</span>
                        </div>
                        <p className={s.projectMeta}>
                          /work/{proj.slug} · {proj.stack.slice(0, 4).join(", ")}
                        </p>
                      </div>

                      <div className={s.rowActions}>
                        <button
                          type="button"
                          className={s.iconBtn}
                          disabled={realIndex === 0}
                          aria-label={`Move ${proj.title} up`}
                          title="Move up"
                          onClick={() => void handleMoveProject(realIndex, -1)}
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          type="button"
                          className={s.iconBtn}
                          disabled={realIndex === projects.length - 1}
                          aria-label={`Move ${proj.title} down`}
                          title="Move down"
                          onClick={() => void handleMoveProject(realIndex, 1)}
                        >
                          <ChevronDown size={16} />
                        </button>
                        <button
                          type="button"
                          className={s.btnSecondary}
                          onClick={() => void handleTogglePublished(proj)}
                        >
                          {proj.published ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          className={s.btnSecondary}
                          onClick={() => setEditingProject(proj)}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>
                        {confirmDeleteId === proj.id ? (
                          <button
                            type="button"
                            className={s.btnDanger}
                            onClick={() => void handleDeleteProject(proj)}
                          >
                            Confirm delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={s.iconBtn}
                            aria-label={`Delete ${proj.title}`}
                            title="Delete project"
                            onClick={() => setConfirmDeleteId(proj.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* CREATIVE WORKS / KARYA TAB */}
        {tab === "gallery" && (
          <section aria-labelledby="tab-gallery">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-gallery" className={s.pageTitle}>
                  Karya &amp; Visual
                </h1>
                <p className={s.pageLead}>
                  Kelola galeri Design Grafis, Motion Bumper, Fotografi, CAD, dan 3D Model yang tampil di /gallery.
                </p>
              </div>
              <button type="button" className={s.btnPrimary} onClick={() => setEditingWork(null)}>
                <Plus size={17} />
                Add creative work
              </button>
            </div>

            <div className={s.toolbar}>
              <div className={s.filterRow} role="group" aria-label="Filter karya by category">
                <button
                  type="button"
                  className={`${s.filterChip} ${galleryCatFilter === "all" ? s.filterChipActive : ""}`}
                  onClick={() => setGalleryCatFilter("all")}
                >
                  All ({gallery.length})
                </button>
                {CREATIVE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`${s.filterChip} ${galleryCatFilter === cat ? s.filterChipActive : ""}`}
                    onClick={() => setGalleryCatFilter(cat)}
                  >
                    {cat} ({gallery.filter((g) => g.category === cat).length})
                  </button>
                ))}
              </div>
            </div>

            {filteredGallery.length === 0 ? (
              <div className={s.emptyState}>
                <h2 className={s.emptyTitle}>No creative works in this category</h2>
                <p className={s.emptyBody}>
                  Upload poster designs, Remotion motion bumpers, photography, CAD blueprints, or Blender 3D renders.
                </p>
                <button type="button" className={s.btnPrimary} onClick={() => setEditingWork(null)}>
                  <Plus size={17} />
                  Add creative work
                </button>
              </div>
            ) : (
              <div className={s.projectList}>
                {filteredGallery.map((work) => (
                  <div key={work.id} className={s.projectRow}>
                    <div className={s.thumb} style={{ background: "#1b162e" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={work.thumbnail} alt={work.title} />
                    </div>
                    <div className={s.projectInfo}>
                      <div className={s.projectTitleLine}>
                        <span className={s.projectTitle}>{work.title}</span>
                        <span className={`${s.statusTag} ${work.published ? s.statusLive : s.statusDraft}`}>
                          {work.published ? "Published" : "Draft"}
                        </span>
                        <span className={s.statusTag}>{work.category}</span>
                        {work.mediaType === "video" && <span className={s.statusTag}>Video</span>}
                      </div>
                      <p className={s.projectMeta}>
                        {work.year} · {work.tools.join(", ")}
                      </p>
                    </div>
                    <div className={s.rowActions}>
                      <button
                        type="button"
                        className={s.btnSecondary}
                        onClick={() => void handleToggleGalleryPublished(work)}
                      >
                        {work.published ? "Unpublish" : "Publish"}
                      </button>
                      <button type="button" className={s.btnSecondary} onClick={() => setEditingWork(work)}>
                        <Pencil size={15} />
                        Edit
                      </button>
                      {confirmDeleteWorkId === work.id ? (
                        <button
                          type="button"
                          className={s.btnDanger}
                          onClick={() => void handleDeleteWork(work)}
                        >
                          Confirm delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={s.iconBtn}
                          aria-label={`Delete ${work.title}`}
                          onClick={() => setConfirmDeleteWorkId(work.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ACTIVITIES / KEGIATAN TAB */}
        {tab === "activities" && (
          <section aria-labelledby="tab-activities">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-activities" className={s.pageTitle}>
                  Postingan Kegiatan
                </h1>
                <p className={s.pageLead}>
                  Tulis dokumentasi pengabdian masyarakat, kepanitiaan, organisasi, kompetisi, dan magang untuk halaman /activities.
                </p>
              </div>
              <button type="button" className={s.btnPrimary} onClick={() => setEditingPost(null)}>
                <Plus size={17} />
                New post
              </button>
            </div>

            <div className={s.toolbar}>
              <div className={s.filterRow} role="group" aria-label="Filter activities by category">
                <button
                  type="button"
                  className={`${s.filterChip} ${actCatFilter === "all" ? s.filterChipActive : ""}`}
                  onClick={() => setActCatFilter("all")}
                >
                  All ({activities.length})
                </button>
                {ACTIVITY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`${s.filterChip} ${actCatFilter === cat ? s.filterChipActive : ""}`}
                    onClick={() => setActCatFilter(cat)}
                  >
                    {cat} ({activities.filter((a) => a.category === cat).length})
                  </button>
                ))}
              </div>
            </div>

            {filteredActivities.length === 0 ? (
              <div className={s.emptyState}>
                <h2 className={s.emptyTitle}>No activity posts in this category</h2>
                <p className={s.emptyBody}>
                  Share documentation of your community service, committees, student organization, or field experiences.
                </p>
                <button type="button" className={s.btnPrimary} onClick={() => setEditingPost(null)}>
                  <Plus size={17} />
                  Create activity post
                </button>
              </div>
            ) : (
              <div className={s.projectList}>
                {filteredActivities.map((post) => (
                  <div key={post.id} className={s.projectRow}>
                    <div className={s.thumb} style={{ background: "#20173a", color: "#f3f1fa" }}>
                      {post.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={post.coverImage} alt={post.title} />
                      ) : (
                        <span>{post.category.slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div className={s.projectInfo}>
                      <div className={s.projectTitleLine}>
                        <span className={s.projectTitle}>{post.title}</span>
                        <span className={`${s.statusTag} ${post.published ? s.statusLive : s.statusDraft}`}>
                          {post.published ? "Published" : "Draft"}
                        </span>
                        <span className={s.statusTag}>{post.category}</span>
                      </div>
                      <p className={s.projectMeta}>
                        /activities/{post.slug} · {post.date} · {post.organization}
                      </p>
                    </div>
                    <div className={s.rowActions}>
                      <button
                        type="button"
                        className={s.btnSecondary}
                        onClick={() => void handleToggleActivityPublished(post)}
                      >
                        {post.published ? "Unpublish" : "Publish"}
                      </button>
                      <button type="button" className={s.btnSecondary} onClick={() => setEditingPost(post)}>
                        <Pencil size={15} />
                        Edit
                      </button>
                      {confirmDeletePostId === post.id ? (
                        <button
                          type="button"
                          className={s.btnDanger}
                          onClick={() => void handleDeletePost(post)}
                        >
                          Confirm delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={s.iconBtn}
                          aria-label={`Delete ${post.title}`}
                          onClick={() => setConfirmDeletePostId(post.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* PROFILE & CV TAB */}
        {tab === "profile" && (
          <section aria-labelledby="tab-profile">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-profile" className={s.pageTitle}>
                  Profile &amp; CV
                </h1>
                <p className={s.pageLead}>
                  Update your downloadable CV PDF, hero headline, bio statement, and social links.
                </p>
              </div>
            </div>

            <div className={s.sectionBlock}>
              <h2 className={s.sectionTitle}>Curriculum Vitae (PDF)</h2>
              <p className={s.sectionDesc}>
                Replacing your CV here automatically updates every Download CV button across the portfolio.
              </p>
              <div className={s.cvBar}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <FileText size={22} color="#b59dff" />
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: 15 }}>Active CV file</strong>
                    <span className={s.cvPath}>{profile.cvUrl}</span>
                  </div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <a href={profile.cvUrl} target="_blank" rel="noopener noreferrer" className={s.btnSecondary}>
                    <ExternalLink size={15} />
                    Preview PDF
                  </a>
                  <label className={s.btnPrimary} style={{ cursor: uploadingCv ? "wait" : "pointer" }}>
                    <Upload size={15} />
                    {uploadingCv ? "Uploading PDF..." : "Upload new CV"}
                    <input
                      type="file"
                      accept="application/pdf"
                      disabled={uploadingCv}
                      style={{ display: "none" }}
                      onChange={(e) => {
                        void handleCvUpload(e.target.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <form className={s.sectionBlock} onSubmit={handleSaveProfile}>
              <h2 className={s.sectionTitle}>Public identity &amp; contact</h2>
              <p className={s.sectionDesc}>Changes apply immediately to the Hero, About, and Contact sections.</p>

              <div className={s.formGrid}>
                <div className={s.field}>
                  <label htmlFor="prof-first" className={s.label}>
                    Hero first display name
                  </label>
                  <input
                    id="prof-first"
                    value={profile.firstName}
                    onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-last" className={s.label}>
                    Hero second display name
                  </label>
                  <input
                    id="prof-last"
                    value={profile.lastName}
                    onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-role" className={s.label}>
                    Hero role subtitle
                  </label>
                  <input
                    id="prof-role"
                    value={profile.role}
                    onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-city" className={s.label}>
                    Location
                  </label>
                  <input
                    id="prof-city"
                    value={profile.city}
                    onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="prof-pitch" className={s.label}>
                    Hero pitch sentence
                  </label>
                  <textarea
                    id="prof-pitch"
                    rows={2}
                    value={profile.pitch}
                    onChange={(e) => setProfile((p) => ({ ...p, pitch: e.target.value }))}
                    className={s.textarea}
                  />
                </div>

                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="prof-about" className={s.label}>
                    About scroll-lit statement
                  </label>
                  <textarea
                    id="prof-about"
                    rows={4}
                    value={profile.aboutStatement}
                    onChange={(e) => setProfile((p) => ({ ...p, aboutStatement: e.target.value }))}
                    className={s.textarea}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-email" className={s.label}>
                    Public email
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-phone" className={s.label}>
                    Phone display
                  </label>
                  <input
                    id="prof-phone"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-wa" className={s.label}>
                    WhatsApp link
                  </label>
                  <input
                    id="prof-wa"
                    type="url"
                    value={profile.whatsapp}
                    onChange={(e) => setProfile((p) => ({ ...p, whatsapp: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-li" className={s.label}>
                    LinkedIn URL
                  </label>
                  <input
                    id="prof-li"
                    type="url"
                    value={profile.linkedin}
                    onChange={(e) => setProfile((p) => ({ ...p, linkedin: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-gh" className={s.label}>
                    GitHub URL
                  </label>
                  <input
                    id="prof-gh"
                    type="url"
                    value={profile.github}
                    onChange={(e) => setProfile((p) => ({ ...p, github: e.target.value }))}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="prof-ig" className={s.label}>
                    Instagram URL
                  </label>
                  <input
                    id="prof-ig"
                    type="url"
                    value={profile.instagram}
                    onChange={(e) => setProfile((p) => ({ ...p, instagram: e.target.value }))}
                    className={s.input}
                  />
                </div>
              </div>

              <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" className={s.btnPrimary} disabled={savingProfile}>
                  {savingProfile ? "Saving..." : "Save profile changes"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* ESSAY & KTI TAB */}
        {tab === "papers" && (
          <section aria-labelledby="tab-papers">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-papers" className={s.pageTitle}>
                  Essay &amp; KTI (Cover Only)
                </h1>
                <p className={s.pageLead}>
                  Displays only the Page 1 cover image and summary on your live portfolio so full manuscripts remain private.
                </p>
              </div>
            </div>

            {papers.length > 0 && (
              <div className={s.certGrid}>
                {papers.map((paper) => (
                  <article key={paper.id} className={s.certCard}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={paper.cover.src}
                      alt={paper.title}
                      className={s.certImg}
                      style={{ aspectRatio: "3 / 4", objectFit: "cover", objectPosition: "top" }}
                    />
                    <div className={s.certBody}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        <span className={`${s.statusTag} ${paper.published ? s.statusPub : s.statusDraft}`}>
                          {paper.category}
                        </span>
                        {!paper.published && <span className={`${s.statusTag} ${s.statusDraft}`}>Hidden</span>}
                      </div>
                      <strong style={{ fontSize: 15, lineHeight: 1.35 }}>{paper.title}</strong>
                      <span style={{ fontSize: 13, color: "#b4adc9" }}>
                        {paper.event} · {paper.year}
                      </span>
                      <div style={{ marginTop: "auto", paddingTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className={s.btnSecondary}
                          onClick={() => void handleTogglePaperPublished(paper)}
                        >
                          {paper.published ? "Hide" : "Publish"}
                        </button>
                        <button
                          type="button"
                          className={s.btnDanger}
                          onClick={() => void handleDeletePaper(paper.id)}
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <form className={s.sectionBlock} onSubmit={handleAddPaper}>
              <h2 className={s.sectionTitle}>Add Essay or KTI cover</h2>
              <p className={s.sectionDesc}>Upload only the Page 1 cover image (PNG/JPG/WebP). Full PDFs are never published.</p>

              <div className={s.formGrid}>
                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="paper-title" className={s.label}>
                    Title
                  </label>
                  <input
                    id="paper-title"
                    required
                    value={paperTitle}
                    onChange={(e) => setPaperTitle(e.target.value)}
                    placeholder="e.g. ProdSens: Smart Factory OEE Monitoring System"
                    className={s.input}
                  />
                </div>
                <div className={s.field}>
                  <label htmlFor="paper-cat" className={s.label}>
                    Type
                  </label>
                  <select
                    id="paper-cat"
                    value={paperCategory}
                    onChange={(e) => setPaperCategory(e.target.value as PaperCategory)}
                    className={s.input}
                  >
                    {PAPER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={s.field}>
                  <label htmlFor="paper-year" className={s.label}>
                    Year
                  </label>
                  <input
                    id="paper-year"
                    required
                    value={paperYear}
                    onChange={(e) => setPaperYear(e.target.value)}
                    placeholder="2026"
                    className={s.input}
                  />
                </div>
                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="paper-event" className={s.label}>
                    Competition / Event / Forum
                  </label>
                  <input
                    id="paper-event"
                    required
                    value={paperEvent}
                    onChange={(e) => setPaperEvent(e.target.value)}
                    placeholder="e.g. National Paper Competition 2026 · HMTI UPS Tegal"
                    className={s.input}
                  />
                </div>
                <div className={s.field}>
                  <label htmlFor="paper-badge" className={s.label}>
                    Highlight badge (optional)
                  </label>
                  <input
                    id="paper-badge"
                    value={paperBadge}
                    onChange={(e) => setPaperBadge(e.target.value)}
                    placeholder="e.g. Juara 1 Nasional"
                    className={s.input}
                  />
                </div>
                <div className={s.field}>
                  <label htmlFor="paper-authors" className={s.label}>
                    Author / Team
                  </label>
                  <input
                    id="paper-authors"
                    value={paperAuthors}
                    onChange={(e) => setPaperAuthors(e.target.value)}
                    className={s.input}
                  />
                </div>
                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="paper-summary" className={s.label}>
                    Short overview (1-2 sentences)
                  </label>
                  <textarea
                    id="paper-summary"
                    rows={3}
                    value={paperSummary}
                    onChange={(e) => setPaperSummary(e.target.value)}
                    placeholder="Brief non-sensitive abstract shown alongside the cover."
                    className={s.textarea}
                  />
                </div>
              </div>

              <div className={s.dropZone} style={{ marginTop: 16 }}>
                <div>
                  <strong style={{ display: "block", fontSize: 14 }}>
                    {paperCover ? "Cover image attached (Page 1 only)" : "Upload Page 1 cover image (required)"}
                  </strong>
                  <span className={s.hint}>
                    {paperCover ? paperCover.src : "Auto-compressed to crisp WebP for fast page loads."}
                  </span>
                </div>
                <label className={s.btnSecondary} style={{ cursor: uploadingPaperCover ? "wait" : "pointer" }}>
                  <Upload size={15} />
                  {uploadingPaperCover ? "Uploading..." : paperCover ? "Replace cover" : "Upload cover"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingPaperCover}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      void handlePaperCoverUpload(e.target.files?.[0]);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>

              <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" className={s.btnPrimary} disabled={savingPaper || uploadingPaperCover}>
                  {savingPaper ? "Saving..." : "Add Essay / KTI cover"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* CERTIFICATES TAB */}
        {tab === "certificates" && (
          <section aria-labelledby="tab-certificates">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-certificates" className={s.pageTitle}>
                  Certificates &amp; Honors
                </h1>
                <p className={s.pageLead}>
                  Honors listed here appear under Education with interactive full-screen preview.
                </p>
              </div>
            </div>

            {certificates.length > 0 && (
              <div className={s.certGrid}>
                {certificates.map((cert) => (
                  <article key={cert.id} className={s.certCard}>
                    {cert.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cert.image.src} alt={cert.title} className={s.certImg} />
                    )}
                    <div className={s.certBody}>
                      <strong style={{ fontSize: 16 }}>{cert.title}</strong>
                      <span style={{ fontSize: 14, color: "#b4adc9" }}>
                        {cert.from} · {cert.when}
                      </span>
                      <div style={{ marginTop: "auto", paddingTop: 10 }}>
                        <button
                          type="button"
                          className={s.btnDanger}
                          onClick={() => void handleDeleteCertificate(cert.id)}
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <form className={s.sectionBlock} onSubmit={handleAddCertificate}>
              <h2 className={s.sectionTitle}>Add certificate or award</h2>
              <p className={s.sectionDesc}>Upload a certificate scan or attach an issuer verification link.</p>

              <div className={s.formGrid}>
                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="cert-title" className={s.label}>
                    Award or certificate title
                  </label>
                  <input
                    id="cert-title"
                    required
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    placeholder="e.g. 1st Place National Industrial Engineering Competition"
                    className={s.input}
                  />
                </div>
                <div className={s.field}>
                  <label htmlFor="cert-from" className={s.label}>
                    Issuing organization
                  </label>
                  <input
                    id="cert-from"
                    required
                    value={certFrom}
                    onChange={(e) => setCertFrom(e.target.value)}
                    placeholder="e.g. HMTI Telkom University"
                    className={s.input}
                  />
                </div>
                <div className={s.field}>
                  <label htmlFor="cert-when" className={s.label}>
                    Date / Year
                  </label>
                  <input
                    id="cert-when"
                    required
                    value={certWhen}
                    onChange={(e) => setCertWhen(e.target.value)}
                    placeholder="e.g. Nov 2026"
                    className={s.input}
                  />
                </div>
                <div className={`${s.field} ${s.fieldFull}`}>
                  <label htmlFor="cert-link" className={s.label}>
                    Verification URL (optional)
                  </label>
                  <input
                    id="cert-link"
                    type="url"
                    value={certLink}
                    onChange={(e) => setCertLink(e.target.value)}
                    placeholder="https://..."
                    className={s.input}
                  />
                </div>
              </div>

              <div className={s.dropZone} style={{ marginTop: 16 }}>
                <div>
                  <strong style={{ display: "block", fontSize: 14 }}>
                    {certImage ? "Certificate image attached" : "Attach certificate image (optional)"}
                  </strong>
                  <span className={s.hint}>
                    {certImage ? certImage.src : "Auto-compressed to WebP for fast lightbox viewing."}
                  </span>
                </div>
                <label className={s.btnSecondary} style={{ cursor: uploadingCertImg ? "wait" : "pointer" }}>
                  <Upload size={15} />
                  {uploadingCertImg ? "Uploading..." : certImage ? "Replace image" : "Upload image"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingCertImg}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      void handleCertImageUpload(e.target.files?.[0]);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>

              <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" className={s.btnPrimary} disabled={savingCert || uploadingCertImg}>
                  {savingCert ? "Saving..." : "Add certificate"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* MESSAGES TAB */}
        {tab === "messages" && (
          <section aria-labelledby="tab-messages">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-messages" className={s.pageTitle}>
                  Inbox
                </h1>
                <p className={s.pageLead}>
                  Direct inquiries submitted through the interactive contact form on your portfolio.
                </p>
              </div>
            </div>

            {messages.length === 0 ? (
              <div className={s.emptyState}>
                <h2 className={s.emptyTitle}>No messages yet</h2>
                <p className={s.emptyBody}>
                  When visitors submit the contact sentence on your portfolio, their message will appear here.
                </p>
              </div>
            ) : (
              <div className={s.msgList}>
                {messages.map((msg) => (
                  <article key={msg.id} className={`${s.msgCard} ${!msg.isRead ? s.msgUnread : ""}`}>
                    <div className={s.msgTop}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <strong style={{ fontSize: 17 }}>{msg.name}</strong>
                        {!msg.isRead && <span className={`${s.statusTag} ${s.navCountAlert}`}>New</span>}
                      </div>
                      <time style={{ fontSize: 13, color: "#9b93b4" }}>
                        {new Date(msg.createdAt).toLocaleString()}
                      </time>
                    </div>
                    <p className={s.msgMeta}>
                      Need: {msg.need} · Timeline: {msg.timeline}
                      {msg.email ? (
                        <>
                          {" "}
                          ·{" "}
                          <a href={`mailto:${msg.email}`} style={{ color: "#b59dff" }}>
                            {msg.email}
                          </a>
                        </>
                      ) : null}
                    </p>
                    <p className={s.msgBody}>{msg.message}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      <button type="button" className={s.btnSecondary} onClick={() => void handleToggleRead(msg)}>
                        {msg.isRead ? "Mark unread" : "Mark as read"}
                      </button>
                      <button type="button" className={s.btnDanger} onClick={() => void handleDeleteMessage(msg.id)}>
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SECURITY TAB */}
        {tab === "security" && (
          <section aria-labelledby="tab-security">
            <div className={s.pageHeader}>
              <div>
                <h1 id="tab-security" className={s.pageTitle}>
                  Security &amp; Login
                </h1>
                <p className={s.pageLead}>
                  Signed in as <strong>{currentAdminEmail}</strong>. Update your studio login email or password below.
                </p>
              </div>
            </div>

            <form className={s.sectionBlock} onSubmit={handleSaveSecurity} style={{ maxWidth: 560 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div className={s.field}>
                  <label htmlFor="sec-email" className={s.label}>
                    Admin login email
                  </label>
                  <input
                    id="sec-email"
                    type="email"
                    required
                    value={secEmail}
                    onChange={(e) => setSecEmail(e.target.value)}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="sec-current" className={s.label}>
                    Current password (required)
                  </label>
                  <input
                    id="sec-current"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={s.input}
                  />
                </div>

                <div className={s.field}>
                  <label htmlFor="sec-new" className={s.label}>
                    New password (leave blank to keep current password)
                  </label>
                  <input
                    id="sec-new"
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={s.input}
                  />
                </div>

                <div style={{ paddingTop: 4 }}>
                  <button type="submit" className={s.btnPrimary} disabled={savingSec}>
                    {savingSec ? "Updating..." : "Update credentials"}
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}
      </main>

      {editingProject !== undefined && (
        <ProjectEditorModal
          project={editingProject}
          onClose={() => setEditingProject(undefined)}
          onSaved={(saved, isNew) => {
            setProjects((prev) => {
              const next = isNew ? [saved, ...prev] : prev.map((p) => (p.id === saved.id ? saved : p));
              return [...next].sort((a, b) => a.order - b.order);
            });
            setEditingProject(undefined);
            showNotice("ok", isNew ? `Published "${saved.title}" to your portfolio.` : `Saved changes to "${saved.title}".`);
          }}
        />
      )}

      {editingWork !== undefined && (
        <GalleryEditorModal
          item={editingWork}
          onClose={() => setEditingWork(undefined)}
          onSaved={(saved, isNew) => {
            setGallery((prev) => {
              const next = isNew ? [saved, ...prev] : prev.map((g) => (g.id === saved.id ? saved : g));
              return [...next].sort((a, b) => a.order - b.order);
            });
            setEditingWork(undefined);
            showNotice("ok", isNew ? `Added "${saved.title}" to Karya.` : `Saved changes to "${saved.title}".`);
          }}
        />
      )}

      {editingPost !== undefined && (
        <ActivityEditorModal
          post={editingPost}
          onClose={() => setEditingPost(undefined)}
          onSaved={(saved, isNew) => {
            setActivities((prev) => {
              const next = isNew ? [saved, ...prev] : prev.map((a) => (a.id === saved.id ? saved : a));
              return [...next].sort((a, b) => a.order - b.order);
            });
            setEditingPost(undefined);
            showNotice("ok", isNew ? `Published activity post "${saved.title}".` : `Saved changes to "${saved.title}".`);
          }}
        />
      )}
    </div>
  );
}
