import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus,
  Edit2,
  Trash2,
  Save,
  X
} from 'lucide-react';

function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [notes, setNotes] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [editingNote, setEditingNote] = useState(null);

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  useEffect(() => {
    // Load notes from localStorage
    const savedNotes = localStorage.getItem('calendar-notes');
    if (savedNotes) {
      setNotes(JSON.parse(savedNotes));
    }
  }, []);

  const saveNotes = (newNotes) => {
    setNotes(newNotes);
    localStorage.setItem('calendar-notes', JSON.stringify(newNotes));
  };

  const getDateKey = (date) => {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const handleDateClick = (date) => {
    if (!date) return;
    
    setSelectedDate(date);
    const dateKey = getDateKey(date);
    const existingNote = notes[dateKey];
    
    if (existingNote) {
      setNoteText(existingNote.text);
      setEditingNote(existingNote);
    } else {
      setNoteText('');
      setEditingNote(null);
    }
    
    setShowModal(true);
  };

  const handleSaveNote = () => {
    if (!selectedDate || !noteText.trim()) {
      setShowModal(false);
      return;
    }

    const dateKey = getDateKey(selectedDate);
    const newNotes = {
      ...notes,
      [dateKey]: {
        text: noteText.trim(),
        date: selectedDate.toISOString(),
        created: editingNote ? editingNote.created : new Date().toISOString(),
        updated: new Date().toISOString()
      }
    };

    saveNotes(newNotes);
    setShowModal(false);
    setNoteText('');
    setEditingNote(null);
  };

  const handleDeleteNote = () => {
    if (!selectedDate) return;

    const dateKey = getDateKey(selectedDate);
    const newNotes = { ...notes };
    delete newNotes[dateKey];

    saveNotes(newNotes);
    setShowModal(false);
    setNoteText('');
    setEditingNote(null);
  };

  const isToday = (date) => {
    const today = new Date();
    return date && 
           date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  };

  const hasNote = (date) => {
    if (!date) return false;
    const dateKey = getDateKey(date);
    return !!notes[dateKey];
  };

  const days_in_month = getDaysInMonth(currentDate);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Kalender & Notes</h3>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigateMonth(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          
          <span className="text-lg font-medium min-w-[200px] text-center">
            {months[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>
          
          <button
            onClick={() => navigateMonth(1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 mb-4">
        {/* Day headers */}
        {days.map((day) => (
          <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
            {day}
          </div>
        ))}
        
        {/* Calendar days */}
        {days_in_month.map((date, index) => (
          <div
            key={index}
            onClick={() => handleDateClick(date)}
            className={`
              relative p-2 h-10 flex items-center justify-center text-sm cursor-pointer transition-colors
              ${date ? 'hover:bg-blue-50' : ''}
              ${isToday(date) ? 'bg-blue-100 text-blue-800 font-bold rounded-lg' : ''}
              ${hasNote(date) ? 'bg-green-50 border border-green-200 rounded-lg' : ''}
              ${!date ? 'cursor-default' : ''}
            `}
          >
            {date && (
              <>
                <span className="relative z-10">{date.getDate()}</span>
                {hasNote(date) && (
                  <div className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full"></div>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      {/* Today's Notes Preview */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Notes Hari Ini</h4>
        {(() => {
          const todayKey = getDateKey(new Date());
          const todayNote = notes[todayKey];
          
          if (todayNote) {
            return (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800">{todayNote.text}</p>
                <button
                  onClick={() => handleDateClick(new Date())}
                  className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                >
                  Edit
                </button>
              </div>
            );
          } else {
            return (
              <div className="text-sm text-gray-500 italic">
                Belum ada notes untuk hari ini.{' '}
                <button
                  onClick={() => handleDateClick(new Date())}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Tambah notes
                </button>
              </div>
            );
          }
        })()}
      </div>

      {/* Note Modal */}
      {showModal && selectedDate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Notes - {selectedDate.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Tambahkan notes untuk tanggal ini..."
                className="w-full h-32 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />

              {editingNote && (
                <div className="text-xs text-gray-500 mt-2">
                  Dibuat: {new Date(editingNote.created).toLocaleString('id-ID')}
                  {editingNote.updated !== editingNote.created && (
                    <span className="block">
                      Diubah: {new Date(editingNote.updated).toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
              )}

              <div className="flex justify-between pt-4">
                <div>
                  {editingNote && (
                    <button
                      onClick={handleDeleteNote}
                      className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200 transition-colors flex items-center space-x-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
                
                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowModal(false)}
                    className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSaveNote}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                  >
                    <Save className="h-4 w-4" />
                    <span>Simpan</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Calendar;