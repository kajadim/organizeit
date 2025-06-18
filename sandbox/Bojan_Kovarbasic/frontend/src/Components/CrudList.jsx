import React, { useEffect, useState } from 'react'
import CrudService from '../Services/CrudService';
import { Link } from 'react-router-dom';
import "./CrudList.css"

const CrudList = () => {

  const [students, setStudents] = useState([])

  useEffect(() => {
    CrudService.getStudents()
    .then(data => {
      setStudents(data)      
    })
    .catch(error => console.error(error))
  }, [])

  const fetchStudents = () => {
    CrudService.getStudents()
    .then(data => setStudents(data))
    .catch(err => console.error("Greška prilikom dohvatanja studenata: ", err));
  };

  const handleDelete = (id) => {
    if (window.confirm("Da li ste sigurni da želite da obrišete studenta?")) {
      CrudService.deleteStudent(id)
      .then(() => fetchStudents())
      .catch(err => console.error("Greška prilikom brisanja studenta: ", err));
    }
    
  }
  
  return (
    <>
        <h2 id="student-list-title">Lista studenata</h2>
        {students.length === 0 ? (
        <p>Nema studenata.</p>
      ) : (
        <table border="1" cellPadding="8" cellSpacing="0" id="student-table">
          <thead>
            <tr>
              <th>Ime</th>
              <th>Prezime</th>
              <th>Broj indeksa</th>
              <th>Godina upisa</th>
              <th>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {students.map(student => (
              <tr key={student.id}>
                <td>{student.ime}</td>
                <td>{student.prezime}</td>
                <td>{student.brojIndeksa}</td>
                <td>{student.godinaUpisa}</td>
                <td>
                  <Link to={`/edit/${student.id}`}>Izmeni</Link>
                  {" | "}
                  <button onClick={() => handleDelete(student.id)}>Obrisi</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

export default CrudList