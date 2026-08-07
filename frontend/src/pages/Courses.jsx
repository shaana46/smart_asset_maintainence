import React, { useEffect, useState, useCallback } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const LEVELS = ["beginner","intermediate","advanced"];
const LEVEL_COLORS = { beginner:"bg-green-100 text-green-700", intermediate:"bg-blue-100 text-blue-700", advanced:"bg-purple-100 text-purple-700" };

function CourseCard({ course, onEnrol, enrolling, enrolled, progress }) {
  return (
    <div className="card p-5 flex flex-col gap-3">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-800 leading-snug">{course.title}</h3>
          <span className={`badge shrink-0 ${LEVEL_COLORS[course.level]}`}>{course.level}</span>
        </div>
        {course.category && <p className="text-xs text-slate-400 mt-1">{course.category}</p>}
        {course.description && <p className="text-sm text-slate-600 mt-2 line-clamp-2">{course.description}</p>}
        <p className="text-xs text-slate-400 mt-2">Instructor: {course.instructor?.name ?? "—"}</p>
      </div>
      {enrolled && (
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Progress</span><span>{progress}%</span></div>
          <div className="w-full h-2 bg-slate-100 rounded-full"><div className="h-full bg-brand-500 rounded-full" style={{ width: `${progress}%` }} /></div>
        </div>
      )}
      <div className="mt-auto pt-2">
        {enrolled ? (
          <span className="text-xs text-green-700 font-medium">✓ Enrolled</span>
        ) : (
          <button className="btn-primary text-sm w-full" disabled={enrolling === course._id} onClick={() => onEnrol(course._id)}>
            {enrolling === course._id ? "Enrolling…" : "Enrol Now"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Courses() {
  const { hasRole, user } = useAuth();
  const isLearner = hasRole("learner");
  const canCreate = hasRole("content_team","instructor","platform_manager");

  const [courses, setCourses] = useState([]);
  const [enrolments, setEnrolments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState("");
  const [filters, setFilters] = useState({ q:"", level:"", page:1 });
  const [total, setTotal] = useState(0);

  const fetch = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 12, ...filters });
    Object.keys(filters).forEach((k) => !filters[k] && params.delete(k));
    const reqs = [api.get(`/courses?${params}`)];
    if (isLearner) reqs.push(api.get("/enrolments/mine"));
    Promise.all(reqs)
      .then(([cr, er]) => {
        setCourses(cr.data.items);
        setTotal(cr.data.total);
        if (er) setEnrolments(er.data.items);
      })
      .finally(() => setLoading(false));
  }, [filters, isLearner]);

  useEffect(() => { fetch(); }, [fetch]);

  async function enrol(courseId) {
    setEnrolling(courseId);
    try {
      await api.post("/enrolments", { courseId });
      fetch();
    } catch (e) {
      alert(e.response?.data?.error?.message || "Enrolment failed.");
    } finally { setEnrolling(""); }
  }

  const enrolmentMap = {};
  for (const e of enrolments) enrolmentMap[e.course?._id] = e;

  const totalPages = Math.ceil(total / 12);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold">Course Catalogue</h1>
          <p className="text-sm text-slate-500">Discover and enrol in learning content.</p>
        </div>
        {canCreate && <button className="btn-primary text-sm">+ New Course</button>}
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <input className="input flex-1 min-w-40" placeholder="Search courses…" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })} />
        <select className="input w-auto" value={filters.level} onChange={(e) => setFilters({ ...filters, level: e.target.value, page: 1 })}>
          <option value="">All levels</option>
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <button className="btn-secondary text-sm" onClick={() => setFilters({ q:"", level:"", page:1 })}>Clear</button>
      </div>

      {isLearner && enrolments.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">My Enrolments</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {enrolments.slice(0, 3).map((e) => (
              <CourseCard key={e._id} course={e.course} enrolled enrolmentMap={enrolmentMap} progress={e.progressPercent} onEnrol={enrol} enrolling={enrolling} />
            ))}
          </div>
        </div>
      )}

      <div>
        {loading ? (
          <div className="py-12 text-center text-slate-500">Loading courses…</div>
        ) : courses.length === 0 ? (
          <div className="py-12 text-center text-slate-400">No courses found.</div>
        ) : (
          <>
            <p className="text-sm text-slate-500 mb-3">{total} course{total !== 1 ? "s" : ""} available</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((course) => {
                const enrolment = enrolmentMap[course._id];
                return (
                  <CourseCard key={course._id} course={course} enrolled={!!enrolment} progress={enrolment?.progressPercent ?? 0} onEnrol={isLearner ? enrol : undefined} enrolling={enrolling} />
                );
              })}
            </div>
          </>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button className="btn-secondary text-sm" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>← Prev</button>
          <span className="px-4 py-2 text-sm text-slate-600">Page {filters.page} of {totalPages}</span>
          <button className="btn-secondary text-sm" disabled={filters.page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next →</button>
        </div>
      )}
    </div>
  );
}
