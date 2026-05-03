package com.noted.noted.services;

import com.noted.noted.models.Projekt;
import com.noted.noted.repositories.ProjektRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProjektService {
    private final ProjektRepository m_repository;

    public ProjektService(ProjektRepository repo) {
        this.m_repository = repo;
    }

    public List<Projekt> findAll(){
        return m_repository.findAll();
    }

    public List<Projekt> getAllUsersProjects(Long userId){
        return m_repository.findByidUzivatele(userId);
    }

    public List<Projekt> getProjectsForUserWOInbox(Long userId){
        return m_repository.getProjectsForUserWOInbox(userId);
    }

    public List<Projekt> najdiProjektyPodleUzivatele(Long idUzivatele) {
        return m_repository.najdiProjektyPodleUzivatele(idUzivatele);
    }

    public Long getCountUsersProjectsAccept(String projectName, Long userId){
        return m_repository.getCountUsersProjectsAccept(projectName, userId);
    }

}