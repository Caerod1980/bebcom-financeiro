import React from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import EntryForm from '../components/EntryForm';
import { entryService } from '../services/api';

const NewEntry = () => {
  const navigate = useNavigate();

    const handleSubmit = async (data) => {
        await entryService.create(data);
        toast.success('Lançamento salvo com sucesso!');
        navigate('/entries');
    };

  const handleClose = () => {
    navigate('/entries');
  };


  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        
        <main className="flex-1 overflow-y-auto">
          <div className="p-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Novo Lançamento</h1>
              <p className="text-gray-600 mt-1">Registre uma entrada ou saída financeira</p>
            </div>
            
            <EntryForm onSubmit={handleSubmit} onClose={handleClose} />
          </div>
        </main>
      </div>
    </div>
  );
};

export default NewEntry;
