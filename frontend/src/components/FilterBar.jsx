export default function FilterBar({ selectedTag, setSelectedTag }) {
  const tags = [
    { id: 'all', label: 'Tümü', className: 'bg-white text-[#185FA5] border-[#85B7EB]' },
    { id: 'relocation', label: 'Taşıma', className: 'bg-white text-[#185FA5] border-transparent' },
    { id: 'closure', label: 'Kapanış', className: 'bg-[#FCEBEB] text-[#791F1F] border-transparent' },
    { id: 'expansion', label: 'Genişleme', className: 'bg-[#EAF3DE] text-[#27500A] border-transparent' },
    { id: 'new_plant', label: 'Yeni Tesis', className: 'bg-[#EEEDFE] text-[#3C3489] border-transparent' },
    { id: 'tender', label: 'İhale', className: 'bg-[#FAEEDA] text-[#633806] border-transparent' }
  ];

  return (
    <div className="flex flex-col border-b border-border-tertiary">
      <div className="flex flex-wrap gap-1.5 p-2 px-3 bg-background-primary">
        {tags.map((tag) => (
          <button 
            key={tag.id}
            onClick={() => setSelectedTag(tag.id)}
            className={`text-[11px] font-medium py-0.5 px-3 rounded-full border select-none transition-colors ${tag.id === selectedTag ? tag.className : 'bg-background-secondary text-text-secondary border-border-tertiary hover:border-border-secondary'}`}
          >
            {tag.label}
          </button>
        ))}
      </div>
    </div>
  );
}

