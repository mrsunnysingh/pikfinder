import {Member,Badge} from './People';
import {directory} from './directory';
import {query,collection,where,limit,getDocs} from 'firebase/firestore';
import {db} from '../firebase';
// src/community/CreatorProfile.jsx
import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarBlank,
  PencilSimple,
  Plus,
  X,
  UserPlus,
  UserCheck,
  FolderSimple,
  Globe
} from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import {
  getCreatorProfile,
  updateCreatorProfile,
  toggleFollowUser,
  isUserFollowing,

  getSavedPostsForUser
} from './communityService';
import { useToast } from '../components/Toast';
import PostCard from './PostCard';

export default function CreatorProfile() {
  const { username } = useParams();
  const [params]=useSearchParams();
  const [check,setCheck]=useState(null);
  const { isLoggedIn, user, toggleAuthModal } = useContext(AppContext);
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' | 'saved'
  const [userPosts, setUserPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    bio: '',
    skills: '',
    portfolioUrl: '',
    coverUrl: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const isOwner=!!user?.uid&&user.uid===profile?.uid;
  const {admin,me,refresh,pending}=useContext(Member);
  const navigate=useNavigate();
  const [problem,setProblem]=useState('');
  const [reviewing,setReviewing]=useState(false);
  const [criteria,setCriteria]=useState(null);
  const [revision,recheck]=useState(0);
  useEffect(()=>{
    let current=true;
    setCriteria(null);
    if(profile?.uid&&!profile.verified&&(isOwner||admin)&&!profile.official){
      directory('',{op:'criteria',uid:profile.uid})
        .then(data=>{if(current)setCriteria(data)})
        .catch(e=>{if(current)setCriteria({error:e.message})});
    }
    return ()=>{current=false};
  },[profile?.uid,profile?.revision,profile?.verified,profile?.official,isOwner,admin,pending,revision]);
  const ready=criteria?.checks?.every(([,ok])=>ok);
  async function review(){
    if(!window.confirm((profile.verified?'Revoke verification for @':'Confirm you checked identity, original work, portfolio ownership and community conduct for @')+profile.username+'?'))return;
    setReviewing(true);
    try{
      const data=await directory('',{op:'verify',reviewed:true,uid:profile.uid,username:profile.username,revision:profile.revision,value:!profile.verified});
      setProfile(data.profile);refresh();
    }catch(e){toast(e.message,'error')}finally{setReviewing(false)}
  }

  // Load profile and their posts
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);setProblem('');setProfile(null);setUserPosts([]);setSavedPosts([]);setActiveTab('posts');setEditModalOpen(false);
      try {
        const p = await getCreatorProfile(username);
        if (!isMounted) return;
        if(!p){setProblem('Creator not found.');return}
        setProfile(p);
        if(params.get('choose')==='1'&&user?.uid===p.uid&&!p.customHandle)setEditModalOpen(true);
        setEditForm({
          username:p.username,
          bio: p.bio || '',
          skills: (p.skills || []).join(', '),
          portfolioUrl: p.portfolioUrl || '',
          coverUrl: p.coverUrl || ''
        });

        if (user?.uid && p.uid) {
          setIsFollowing(isUserFollowing(user.uid, p.uid));
        }

        // Fetch their posts
        const snapshot=await getDocs(query(collection(db,'community_posts'),where('status','==','approved'),where('authorId','==',p.uid),limit(50)));
        if(isMounted)setUserPosts(snapshot.docs.map(d=>({...d.data(),postId:d.id})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)));

        // If viewing own profile, also load saved posts
        if (user?.uid && user.uid === p.uid) {
          const saved = await getSavedPostsForUser(user.uid);
          if (isMounted) setSavedPosts(saved);
        }
      } catch {
        if(isMounted)setProblem('Could not load creator data. Please retry.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [username, user,me?.username,me?.revision]);

  const handleFollow = async () => {
    if (!isLoggedIn) {
      toggleAuthModal('login');
      return;
    }
    try {
      const res = await toggleFollowUser(user.uid, profile.uid, user);
      setIsFollowing(res.isFollowing);
      setProfile((prev) => ({
        ...prev,
        followersCount: Math.max(0, (prev.followersCount || 0) + (res.isFollowing ? 1 : -1))
      }));
      toast(
        res.isFollowing
          ? `Now following ${profile.displayName}!`
          : `Unfollowed ${profile.displayName}.`,
        'success'
      );
    } catch (err) {
      toast(err.message || 'Follow failed', 'error');
    }
  };

  const candidate=editForm.username||'';
  const changing=!!profile&&candidate!==profile.username;
  const valid=/^[a-z][a-z0-9_]{2,23}$/.test(candidate);
  const checked=check?.name===candidate?check:null;
  useEffect(()=>{
    if(!editModalOpen||!changing||!valid)return;
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const result=await directory('',{op:'availability',username:candidate});
        if(active)setCheck({name:candidate,ok:result.available,text:result.available?'Username available':'Already taken. Try another username.'});
      }catch(e){if(active)setCheck({name:candidate,ok:false,text:e.message})}
    },350);
    return()=>{active=false;clearTimeout(timer)};
  },[candidate,changing,valid,editModalOpen]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if(changing&&(!valid||!checked?.ok||!window.confirm('Use @'+candidate+' as your permanent PikCircle username?')))return;
    setSavingProfile(true);
    try {
      const skillsArray = editForm.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await updateCreatorProfile(profile.uid, {
        username:editForm.username,
        bio: editForm.bio.trim(),
        skills: skillsArray,
        portfolioUrl: editForm.portfolioUrl.trim(),
        coverUrl: editForm.coverUrl.trim()
      });

      setProfile(updated);refresh();navigate('/community/profile/'+updated.username,{replace:true});
      setEditModalOpen(false);
      toast('Profile updated successfully!', 'success');
    } catch (err) {
      toast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="pikcircle-profile-header" style={{ minHeight: '380px', opacity: 0.6 }}>
        <div style={{ height: '200px', background: 'var(--border)' }} />
        <div style={{ padding: '24px' }}>
          <div style={{ width: '160px', height: '24px', background: 'var(--border)', borderRadius: '6px', marginBottom: '8px' }} />
          <div style={{ width: '100px', height: '14px', background: 'var(--border)', borderRadius: '6px' }} />
        </div>
      </div>
    );
  }

  if(!profile)return <div className="pikcircle-empty-box"><h2>{problem||'Creator unavailable'}</h2><Link to="/community">Browse creators</Link></div>;
  const joinDate = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : 'Recently';

  return (
    <div className={profile.verified?"pikcircle-profile-view pc-distinct":"pikcircle-profile-view"}>
      {/* Profile Header Banner */}
      <section className="pikcircle-profile-header">
        {profile.verified?<div className="pc-banner">
          {profile.coverUrl&&<img src={profile.coverUrl} alt="" referrerPolicy="no-referrer"/>}
          <span>{profile.official?'PikCircle admin':'Verified creator'}</span>
        </div>:<img
          src={profile.coverUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80'}
          alt="Profile cover banner"
          className="pikcircle-profile-cover"
        />}

        <div className="pikcircle-profile-info-row">
          <div className="pikcircle-profile-avatar-wrap">
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="pikcircle-profile-avatar"
            />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isOwner ? (
              <button
                type="button"
                className="pikcircle-action-pill-btn"
                style={{ padding: '8px 16px', fontSize: '0.88rem' }}
                onClick={() => setEditModalOpen(true)}
              >
                <PencilSimple size={16} weight="bold" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                type="button"
                className={`pikcircle-compose-btn ${isFollowing ? 'following' : ''}`}
                style={{
                  width: 'auto',
                  padding: '9px 22px',
                  fontSize: '0.9rem',
                  background: isFollowing ? 'var(--card-bg)' : undefined,
                  color: isFollowing ? 'var(--text)' : undefined,
                  border: isFollowing ? '1px solid var(--border)' : undefined,
                  boxShadow: isFollowing ? 'none' : undefined
                }}
                onClick={handleFollow}
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={18} weight="bold" />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={18} weight="bold" />
                    <span>Follow</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="pikcircle-profile-body">
          <h1 className="pikcircle-profile-name">{profile.displayName}<Badge person={profile}/></h1>
          <div className="pikcircle-profile-handle">@{profile.username}</div>
          <div className="pc-actions">
            <button onClick={async()=>{try{await navigator.clipboard.writeText('https://pikcircle.pikfinder.com/community/profile/'+profile.username);toast('Profile link copied','success')}catch{toast('Copy @'+profile.username,'error')}}}>Copy profile link</button>
            {isOwner&&me&&!admin&&!profile.verified&&<button disabled={pending||reviewing||!ready||criteria?.pending} onClick={async()=>{
              setReviewing(true);
              try{await directory('',{op:'request'});refresh();recheck(n=>n+1);toast('Request sent to the admin','success')}
              catch(e){toast(e.message,'error')}finally{setReviewing(false)}
            }}>{pending||criteria?.pending?'Verification pending':'Request verification'}</button>}
            {admin&&!isOwner&&<button disabled={reviewing||(!profile.verified&&(!ready||!criteria?.pending))} onClick={review}>{profile.verified?'Revoke verification':'Verify creator'}</button>}
          </div>
          {problem&&<p role="alert">{problem}</p>}

          {(isOwner||admin)&&!profile.official&&!profile.verified&&<details style={{marginBlock:16,padding:16,border:'1px solid var(--rule)',borderRadius:16,textAlign:'left'}}>
            <summary style={{cursor:'pointer',fontWeight:600}}>Verification checklist {criteria?.checks&&' · '+criteria.checks.filter(c=>c[1]).length+'/'+criteria.checks.length}</summary>
            <p>Free for all creators. An admin checks identity, portfolio ownership, original work and community conduct before awarding a badge.</p>
            {criteria?.feedback&&<p>Reviewer feedback: {criteria.feedback}</p>}
            {criteria?.error||(!criteria?'Checking requirements...':criteria.checks.map(([label,ok])=><div key={label} style={{paddingBlock:4}}>{ok?'✓ Complete':'○ Needed'} · {label}</div>))}
            <button type="button" className="lt-btn lt-btn-secondary" onClick={()=>recheck(n=>n+1)}>Refresh checklist</button>
          </details>}
          {/* Bio */}
          {profile.bio && <p className="pikcircle-profile-bio">{profile.bio}</p>}

          {/* Skills / Disciplines */}
          {profile.skills && profile.skills.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              {profile.skills.map((skill, idx) => (
                <span key={idx} className="pikcircle-skill-tag">
                  {skill}
                </span>
              ))}
            </div>
          )}

          {/* Metadata & Links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
            {profile.portfolioUrl && (
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontWeight: '600', textDecoration: 'none' }}
              >
                <Globe size={16} weight="bold" />
                <span>{profile.portfolioUrl.replace(/^https?:\/\//, '')}</span>
              </a>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CalendarBlank size={16} />
              <span>Joined {joinDate}</span>
            </div>
          </div>

          {/* Followers / Following Stats */}
          <div className="pikcircle-profile-stats">
            <div className="pikcircle-stat-unit">
              <strong>{userPosts.length}</strong>
              <span>Posts</span>
            </div>

          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="pikcircle-feed-header" style={{ marginBottom: '20px', padding: '12px 20px' }}>
        <div className="pikcircle-feed-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'posts'}
            className={`pikcircle-tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
            onClick={() => setActiveTab('posts')}
          >
            Showcases & Posts ({userPosts.length})
          </button>
          {isOwner && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'saved'}
              className={`pikcircle-tab-btn ${activeTab === 'saved' ? 'active' : ''}`}
              onClick={() => setActiveTab('saved')}
            >
              Saved Bookmarks ({savedPosts.length})
            </button>
          )}
        </div>
      </div>

      {/* Posts Stream */}
      {activeTab === 'posts' && (
        <div>
          {userPosts.length > 0 ? (
            userPosts.map((post) => (
              <PostCard
                key={post.postId}
                post={post}
                onDelete={(delId) => setUserPosts((prev) => prev.filter((p) => p.postId !== delId))}
              />
            ))
          ) : (
            <div className="pikcircle-empty-box">
              <FolderSimple size={48} weight="duotone" className="pikcircle-empty-icon" />
              <h3 className="pikcircle-empty-title">No showcases published yet</h3>
              <p className="pikcircle-empty-desc">
                {isOwner
                  ? 'Upload your first creative showcase to share your portfolio with the designer community.'
                  : `${profile.displayName} hasn't published any public showcases yet.`}
              </p>
              {isOwner && (
                <Link
                  to="/community/create"
                  className="pikcircle-compose-btn"
                  style={{ width: 'auto', textDecoration: 'none' }}
                >
                  <Plus size={16} weight="bold" />
                  <span>Create First Post</span>
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* Saved Bookmarks tab */}
      {activeTab === 'saved' && isOwner && (
        <div>
          {savedPosts.length > 0 ? (
            savedPosts.map((post) => (
              <PostCard
                key={post.postId}
                post={post}
                onDelete={(delId) => setSavedPosts((prev) => prev.filter((p) => p.postId !== delId))}
              />
            ))
          ) : (
            <div className="pikcircle-empty-box">
              <FolderSimple size={48} weight="duotone" className="pikcircle-empty-icon" />
              <h3 className="pikcircle-empty-title">No saved bookmarks yet</h3>
              <p className="pikcircle-empty-desc">
                When you bookmark design inspiration or discussions, they will appear here.
              </p>
              <Link to="/community" className="pikcircle-compose-btn" style={{ width: 'auto', textDecoration: 'none' }}>
                Browse Community Feed
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="pikcircle-modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div
            className="pikcircle-modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '580px' }}
          >
            <div className="pikcircle-modal-header">
              <h3>Edit Creator Profile</h3>
              <button
                type="button"
                className="pikcircle-dots-btn"
                onClick={() => setEditModalOpen(false)}
              >
                <X size={20} weight="bold" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="pikcircle-form-group">
                <label className="pikcircle-form-label">PikCircle username
                  <input required pattern="[a-z][a-z0-9_]{2,23}" className="pikcircle-text-input" value={editForm.username} readOnly={profile.customHandle} autoComplete="off" spellCheck={false} maxLength={24} onChange={e=>{setCheck(null);setEditForm({...editForm,username:e.target.value.trim().replace(/^@/,'').toLowerCase()})}}/>
                </label>
                <span className="pc-check" role="status" data-ok={checked?.ok}>{changing?(!valid?'Start with a letter and use 3 to 24 letters, digits or underscores.':checked?.text||'Checking availability...'):'@'+profile.username}</span>
                <small>Choose a permanent handle once. Use 3 to 24 lowercase letters, digits or underscores. Start with a letter. Your name and photo come from your PikFinder account. Only the blue badge requires admin approval.</small>
                <Link to="/settings">Edit name and photo in account settings</Link>
              </div>

              <div className="pikcircle-form-group">
                <label className="pikcircle-form-label">Bio / Tagline</label>
                <textarea
                  className="pikcircle-comment-textarea"
                  rows={3}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  placeholder="Tell designers about your design focus, tools, and background..."
                />
              </div>

              <div className="pikcircle-form-group">
                <label className="pikcircle-form-label">Skills & Disciplines (comma separated)</label>
                <input
                  type="text"
                  className="pikcircle-text-input"
                  value={editForm.skills}
                  onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                  placeholder="Figma, UI/UX, Design Systems, 3D, Blender"
                />
              </div>

              <div className="pikcircle-form-group">
                <label className="pikcircle-form-label">Portfolio or Website URL</label>
                <input
                  type="url"
                  className="pikcircle-text-input"
                  value={editForm.portfolioUrl}
                  onChange={(e) => setEditForm({ ...editForm, portfolioUrl: e.target.value })}
                  placeholder="https://yourportfolio.design"
                />
              </div>



              <div className="pikcircle-form-group">
                <label className="pikcircle-form-label">Cover Banner URL</label>
                <input
                  type="url"
                  className="pikcircle-text-input"
                  value={editForm.coverUrl}
                  onChange={(e) => setEditForm({ ...editForm, coverUrl: e.target.value })}
                  placeholder="https://example.com/cover.jpg"
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button
                  type="button"
                  className="pikcircle-action-pill-btn"
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile||(changing&&(!valid||!checked?.ok))}
                  className="pikcircle-compose-btn"
                  style={{ width: 'auto', padding: '10px 24px' }}
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
