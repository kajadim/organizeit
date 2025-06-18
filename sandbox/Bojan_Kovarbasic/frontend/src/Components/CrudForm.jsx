import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CrudService from '../Services/CrudService'

const CrudForm = () => {

    const [student, setStudent] = useState({
      ime: "",
      prezime: "",
      brojIndeksa: "",
      godinaUpisa: ""
    })

    const navigate = useNavigate()
    const { id } = useParams()

    useEffect(() => {
        if(id)
        {
          CrudService.getStudentById(id)
          .then(student => {
            console.log(student);
            
            setStudent(student)
          })
          .catch(error => console.log("Greska prilikom edit-a student-a: ", error));
        }
    }, [id])

    const handleChange = (e) => {
        setStudent({...student, [e.target.name]: e.target.value})
    }

    const handleSubmit = (e) =>
    {
        e.preventDefault();

        if(id)
        {
            CrudService.updateStudent(id, student)
            .then(() => navigate("/"))
            .catch(error => console.error(error))
        }
        else
        {
          console.log(student);
          
            CrudService.addStudent(student)
            .then(() => navigate("/"))
            .catch(error => console.error(error))
        }
    }

  return (
    <div>
      <h2>{id ? "Izmeni studenta" : "Dodaj studenta"}</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Ime: </label>
          <input name="ime" value={student.ime} onChange={handleChange} required />
        </div>
        <div>
          <label>Prezime: </label>
          <input name="prezime" value={student.prezime} onChange={handleChange} required />
        </div>
        <div>
          <label>Broj indeksa: </label>
          <input name="brojIndeksa" type="number" value={student.brojIndeksa} onChange={handleChange} required />
        </div>
        <div>
          <label>Godina upisa: </label>
          <input name="godinaUpisa" type="number" value={student.godinaUpisa} onChange={handleChange} required />
        </div>
        <button type="submit">{id ? "Izmeni" : "Dodaj"}</button>
      </form>
    </div>
  )
}

export default CrudForm