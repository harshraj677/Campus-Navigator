package com.campusnavigator.repository;

import com.campusnavigator.model.CampusData;

/** Storage boundary. A PostgreSQL implementation can replace the JSON one without other changes. */
public interface CampusDataRepository {

    CampusData load();

    void save(CampusData data);
}
